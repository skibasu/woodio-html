import gsap from "gsap"
import { ScrollTrigger } from "gsap/ScrollTrigger"
import Lenis from "lenis"
import "lenis/dist/lenis.css"
import { createTransition } from "./transition.js"
import { createWorkshopFilm } from "./workshop-film.js"
import { createPortfolioEntrance } from "./portfolio-entrance.js"
import { createPortfolioPagination } from "./portfolio-pagination.js"

gsap.registerPlugin(ScrollTrigger)
const pages = [...document.querySelectorAll("main > .page")]
const nav = document.querySelector("#navigation")
const menuButton = document.querySelector(".menu-toggle")
const motion = matchMedia("(prefers-reduced-motion: reduce)")
const portfolioPagination = createPortfolioPagination(document.querySelector("#portfolio"), motion)
const video = document.querySelector("#hero-video")
const motionButton = document.querySelector("#motion-control")
const titles = Object.fromEntries(pages.map((page) => [page.id, page.dataset.title]))
let current = titles[location.hash.slice(1)] ? location.hash.slice(1) : "start"
let busy = false,
    queued = null,
    lenis,
    pageContext,
    intro
let userPaused = false,
    heroVisible = true,
    videoAvailable = false
let transition = null
let workshopCamera = null,
    cameraTravel = false
let disposed = false
let homeFrameCallback = null
let homeVisualSettled = false
let resolveHomeVisual
const homeVisualReady = new Promise((resolve) => { resolveHomeVisual = resolve })
function settleHomeVisual() {
    if (homeVisualSettled) return
    homeVisualSettled = true
    if (homeFrameCallback !== null) video.cancelVideoFrameCallback?.(homeFrameCallback)
    homeFrameCallback = null
    performance.mark("home-background-ready")
    resolveHomeVisual()
}
function watchHomeFrame() {
    if (homeVisualSettled || homeFrameCallback !== null) return
    if (video.requestVideoFrameCallback) homeFrameCallback = video.requestVideoFrameCallback(settleHomeVisual)
    else requestAnimationFrame(() => requestAnimationFrame(settleHomeVisual))
}
// Keep the chosen Home playback speed; the film transport handles navigation.
video.defaultPlaybackRate = 1
video.playbackRate = 1
const ticker = (time) => lenis?.raf(time * 1000)
gsap.ticker.lagSmoothing(0)
const closeMenu = () => {
    nav.classList.remove("is-open")
    menuButton.setAttribute("aria-expanded", "false")
    menuButton.textContent = "Menu"
    document.querySelector("main").inert = false
    document.body.classList.remove("menu-open")
}
menuButton.addEventListener("click", () => {
    const open = menuButton.getAttribute("aria-expanded") !== "true"
    nav.classList.toggle("is-open", open)
    menuButton.setAttribute("aria-expanded", String(open))
    menuButton.textContent = open ? "Close" : "Menu"
    document.querySelector("main").inert = open
    document.body.classList.toggle("menu-open", open)
})
document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
        const wasOpen = menuButton.getAttribute("aria-expanded") === "true"
        closeMenu()
        if (wasOpen) menuButton.focus()
    }
    if (e.key === "Tab" && menuButton.getAttribute("aria-expanded") === "true") {
        const items = [...document.querySelectorAll(".header a,.menu-toggle")]
        const first = items[0],
            last = items.at(-1)
        if (e.shiftKey && document.activeElement === first) {
            e.preventDefault()
            last.focus()
        } else if (!e.shiftKey && document.activeElement === last) {
            e.preventDefault()
            first.focus()
        }
    }
})
const desktopQuery = matchMedia("(min-width:761px)")
desktopQuery.addEventListener("change", closeMenu)

function setPage(id, focus = false) {
    pageContext?.revert()
    intro?.revert()
    // Hide before exposing Home, including the frame beneath the return film.
    if (id === "start" && !motion.matches) document.documentElement.classList.add("home-entry-pending")
    if (id === "portfolio") document.querySelector("#portfolio").dataset.entrance = motion.matches ? "complete" : "waiting"
    pages.forEach((page) => {
        page.hidden = page.id !== id
    })
    current = id
    portfolioPagination.sync()
    document.body.dataset.page = id
    document.title = `${titles[id]} — Studio Wood Yo`
    document.querySelectorAll('.header a[href^="#"]').forEach((a) => {
        if (a.hash === `#${id}`) a.setAttribute("aria-current", "page")
        else a.removeAttribute("aria-current")
    })
    window.scrollTo(0, 0)
    lenis?.scrollTo(0, { immediate: true, force: true })
    if (focus) {
        const heading = document.querySelector(`#${id} h1`)
        heading.tabIndex = -1
        heading.focus({ preventScroll: true })
    }
    refreshMotion()
    ScrollTrigger.refresh()
}

function revealHome() {
    intro?.revert()
    const home = document.querySelector("#start")
    const targets = [...home.querySelectorAll(".hero-content > *, .hero-bottom > *")]
    home.dataset.entrance = "waiting"
    // A cinematic page entrance: each fade takes half the horizontal travel time.
    const entrance = gsap.timeline({
        paused: true,
        onStart: () => { home.dataset.entrance = "running"; performance.mark("home-content-start") },
        onComplete: () => {
            gsap.set(targets, { clearProps: "opacity,transform" })
            home.dataset.entrance = "complete"
        },
    })
        .fromTo(targets, { x: -30 }, { x: 0, duration: 1.2, stagger: 0.15, ease: "power3.out" }, 0.15)
        .fromTo(targets, { opacity: 0 }, { opacity: 1, duration: 0.6, stagger: 0.15, ease: "power3.out" }, 0.15)
    intro = entrance
    document.documentElement.classList.remove("home-entry-pending")
    Promise.all([homeVisualReady, document.fonts.ready]).then(() => {
        if (!disposed && intro === entrance && current === "start" && !motion.matches) entrance.play(0)
    })
}

function reveal(id) {
    if (motion.matches) return
    if (id === "start") { revealHome(); return }
    if (id === "portfolio") {
        const scope = document.querySelector("#portfolio")
        pageContext = gsap.context(() => { createPortfolioEntrance(scope) }, scope)
        return
    }
    const scope = document.getElementById(id)
    pageContext = gsap.context(() => {
        scope.querySelectorAll("[data-reveal]").forEach((heading) => {
            // The full accessible name remains on the heading; split words are decorative.
            let wrapper = heading.querySelector(".animated-words")
            if (!wrapper) {
                heading.setAttribute("aria-label", heading.innerText.replace(/\s+/g, " ").trim())
                wrapper = document.createElement("span")
                wrapper.className = "animated-words"
                wrapper.setAttribute("aria-hidden", "true")
                while (heading.firstChild) wrapper.append(heading.firstChild)
                heading.append(wrapper)
                const walker = document.createTreeWalker(wrapper, NodeFilter.SHOW_TEXT)
                const nodes = []
                while (walker.nextNode()) nodes.push(walker.currentNode)
                nodes.forEach((node) => {
                    const fragment = document.createDocumentFragment()
                    node.textContent.split(/(\s+)/).forEach((word) => {
                        if (!word) return
                        if (/\s/.test(word)) fragment.append(document.createTextNode(word))
                        else {
                            const span = document.createElement("span")
                            span.className = "word"
                            span.textContent = word
                            fragment.append(span)
                        }
                    })
                    node.replaceWith(fragment)
                })
            }
            const updatedText = id === "start" || id === "portfolio"
            gsap.from(wrapper.querySelectorAll(".word"), { y: updatedText ? 52 : 24, opacity: updatedText ? 0 : 0.35, duration: 1.15, stagger: 0.07, ease: "power3.out", scrollTrigger: { trigger: heading, start: "top 94%", once: true } })
        })
    }, scope)
}

async function navigate(id, push = true) {
    if (!titles[id]) return
    if (busy) {
        queued = { id, push }
        return
    }
    if (id === current) {
        closeMenu()
        return
    }
    busy = true
    closeMenu()
    lenis?.stop()
    const from = current
    const spatial = (from === "start" && id === "portfolio") || (from === "portfolio" && id === "start")
    const change = () => {
        setPage(id, true)
        if (push) history.pushState({ page: id }, "", `#${id}`)
    }
    try {
        if (motion.matches || !transition) change()
        else if (spatial && workshopCamera) {
            cameraTravel = true
            await workshopCamera.play({ toPortfolio: id === "portfolio", change, fromPage: document.getElementById(from), onEnter: () => reveal(id) })
        } else await transition.play(change)
    } finally {
        cameraTravel = false
        busy = false
        lenis?.start()
        refreshMotion()
        if (!(spatial && workshopCamera && !motion.matches && id === "portfolio")) reveal(id)
        ScrollTrigger.refresh()
    }
    if (queued) {
        const next = queued
        queued = null
        navigate(next.id, next.push)
    }
}
document.addEventListener("click", (e) => {
    const a = e.target.closest('a[href^="#"]')
    if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return
    const id = a.hash.slice(1)
    if (!titles[id]) return
    e.preventDefault()
    navigate(id)
})
window.addEventListener("popstate", () => navigate(titles[location.hash.slice(1)] ? location.hash.slice(1) : "start", false))

function configureMotion() {
    lenis?.destroy()
    lenis = undefined
    gsap.ticker.remove(ticker)
    pageContext?.revert()
    intro?.revert()
    transition?.destroy()
    transition = null
    workshopCamera?.destroy()
    workshopCamera = null
    if (!motion.matches) {
        lenis = new Lenis({ duration: 1.15, smoothWheel: true, autoRaf: false })
        lenis.on("scroll", ScrollTrigger.update)
        gsap.ticker.add(ticker)
        transition = createTransition(document.querySelector("#transition"), document.querySelector("#transition-canvas"))
        workshopCamera = createWorkshopFilm(video, document.querySelector(".hero-poster"))
    }
    if (motion.matches) {
        document.documentElement.classList.remove("home-entry-pending")
        settleHomeVisual()
        document.querySelector("#portfolio").dataset.entrance = "complete"
    }
    refreshMotion()
    reveal(current)
}
function refreshMotion() {
    // During a film handoff the transport owns play/pause, including preparation.
    if (cameraTravel) return
    const shouldPlay = videoAvailable && !motion.matches && !userPaused && heroVisible && current === "start" && !document.hidden && !cameraTravel
    motionButton.hidden = !videoAvailable || motion.matches
    motionButton.textContent = userPaused ? "Play video" : "Pause video"
    motionButton.setAttribute("aria-pressed", String(userPaused))
    if (shouldPlay)
        video
            .play()
            .then(() => {
                if (disposed) return
                video.classList.add("is-playing")
                watchHomeFrame()
            })
            .catch(() => {
                video.classList.remove("is-playing")
                motionButton.textContent = "Play video"
                userPaused = true
                settleHomeVisual() // Autoplay blocked: reveal over the still image.
            })
    else video.pause()
}
motionButton.addEventListener("click", () => {
    userPaused = !userPaused
    refreshMotion()
})
video.addEventListener(
    "canplay",
    () => {
        videoAvailable = true
        refreshMotion()
    },
    { once: true },
)
video.addEventListener("error", () => {
    videoAvailable = false
    settleHomeVisual() // A failed video must never leave the Home content hidden.
    video.classList.remove("is-playing")
    motionButton.hidden = true
})
const heroObserver = new IntersectionObserver(
    ([entry]) => {
        heroVisible = entry.isIntersecting
        refreshMotion()
    },
    { threshold: 0.03 },
)
heroObserver.observe(document.querySelector(".hero"))
document.addEventListener("visibilitychange", refreshMotion)
motion.addEventListener("change", configureMotion)

document.querySelector("#order-form").addEventListener("submit", (e) => {
    e.preventDefault()
    const data = new FormData(e.target)
    const message = `Hi Studio Wood Yo!\n\nMy name is ${data.get("name")}. I’d like to enquire about a project:\n\nEquipment: ${data.get("device")}\nType: ${data.get("type")}\n\n${data.get("details")}\n\nContact: ${data.get("email")}\n\nPlease let me know about the available options, price and lead time.`
    document.querySelector("#order-message").value = message
    document.querySelector("#order-result").hidden = false
    document.querySelector("#order-result").scrollIntoView({ behavior: motion.matches ? "instant" : "smooth", block: "center" })
    lenis?.resize()
    ScrollTrigger.refresh()
})
document.querySelector("#copy-order").addEventListener("click", async () => {
    const field = document.querySelector("#order-message")
    try {
        await navigator.clipboard.writeText(field.value)
        document.querySelector("#copy-status").textContent = "Message copied. You can paste it into Instagram."
    } catch {
        field.focus()
        field.select()
        document.querySelector("#copy-status").textContent = "Your message is selected. Copy it using your keyboard shortcut or your phone’s menu."
    }
})
setPage(current)
configureMotion()
// Load video only for visitors who allow motion and are not saving data.
if (!motion.matches && !navigator.connection?.saveData) video.load()
else settleHomeVisual()
document.fonts.ready.then(() => {
    if (!disposed) ScrollTrigger.refresh()
})
document.querySelectorAll("img").forEach((img) =>
    img.addEventListener(
        "load",
        () => {
            lenis?.resize()
            ScrollTrigger.refresh()
        },
        { once: true },
    ),
)
window.addEventListener("pagehide", () => {
    disposed = true
    if (homeFrameCallback !== null) video.cancelVideoFrameCallback?.(homeFrameCallback)
    pageContext?.revert()
    intro?.kill()
    lenis?.destroy()
    gsap.ticker.remove(ticker)
    transition?.destroy()
    workshopCamera?.destroy()
    heroObserver.disconnect()
    motion.removeEventListener("change", configureMotion)
    desktopQuery.removeEventListener("change", closeMenu)
    document.removeEventListener("visibilitychange", refreshMotion)
    video.pause()
})
window.addEventListener("pageshow", (e) => {
    if (e.persisted) location.reload()
})
