import './style.css'

import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ScrollSmoother } from "gsap/ScrollSmoother";
gsap.registerPlugin(ScrollTrigger,ScrollSmoother);

// Phones/tablets use native scroll (no ScrollSmoother)
const isTouchDevice = window.matchMedia('(pointer: coarse)').matches;

/*
 * Holds a section in place while its animation scrubs, then lets the page continue.
 * - Desktop: GSAP pin (works with ScrollSmoother).
 * - Touch: native `position: sticky`. The browser handles it on the compositor, so there's
 *   no jump when the section is released (a GSAP pin releases late on native mobile scroll).
 * Returns the ScrollTrigger options to spread into the timeline's scrollTrigger.
 */
function holdSection(section, distance) {
    if (!isTouchDevice) {
        return {
            trigger: section,
            start: "top top",
            end: () => `+=${distance()}`,
            pin: true,
            pinSpacing: true,
            anticipatePin: 1,
        };
    }

    // Wrap the section in a track as tall as the section + the scroll distance
    const track = document.createElement('div');
    track.style.width = '100%';
    track.style.position = 'relative';
    section.parentNode.insertBefore(track, section);
    track.appendChild(section);

    // Move the section's vertical margins to the track so the sticky range stays exact
    const cs = getComputedStyle(section);
    track.style.marginTop = cs.marginTop;
    track.style.marginBottom = cs.marginBottom;
    section.style.marginTop = '0';
    section.style.marginBottom = '0';
    section.style.position = 'sticky';
    section.style.top = '0';

    const setTrackHeight = () => {
        track.style.height = `${section.offsetHeight + distance()}px`;
    };
    setTrackHeight();
    ScrollTrigger.addEventListener('refreshInit', setTrackHeight);

    return { trigger: track, start: "top top", end: "bottom bottom" };
}

 
window.addEventListener('DOMContentLoaded', () => {
  document.documentElement.style.visibility = 'visible';
  document.documentElement.style.opacity = '1';

    // Initialize all functions after DOM is loaded
    Rotation();
    ParallaxEffect();
    SmoothScroll();
    PinningEffect();
    ServiceCard();
    ServicesScroll();
    Gallery();
    AutoplayVideos();

    // Text/images change element heights once loaded: recompute pin/scroll positions
    document.fonts?.ready.then(() => ScrollTrigger.refresh());
    window.addEventListener('load', () => ScrollTrigger.refresh());
});





function Rotation() {
    // Logo variables
    const canvasLogo = document.getElementById("rotatingLogo");
    if (!canvasLogo) return;
    const contextLogo = canvasLogo.getContext("2d");
    const logo = {
        canvas: canvasLogo,
        ctx: contextLogo,
        text: "NAIL SALON",
        radius: 235,
        fontSize: 80,
        weight: "200",
        centerX: canvasLogo.width / 2,
        centerY: canvasLogo.height / 2,
        rotationAngle: 0,
        angleIncrement: Math.PI / ("NAIL SALON".length*1.3),
        hasImage: true,
        cssSize: 600,
        dpr: Math.min(window.innerWidth >= 1024 ? 3 : 2, Math.max(1, window.devicePixelRatio || 1))
    };
    const img = new Image();
    img.src = "/logos/logo.webp";

    // Gallery variables
    const canvasTextGallery = document.getElementById("rotatingTextGallery");
    if (!canvasTextGallery) return;
    const contextTextGallery = canvasTextGallery.getContext("2d");
    const textGallery = {
        canvas: canvasTextGallery,
        ctx: contextTextGallery,
        text: "WHAT WE DO",
        radius: 120,
        fontSize: 30,
        weight: "200",
        centerX: canvasTextGallery.width / 2,
        centerY: canvasTextGallery.height / 2,
        rotationAngle: 0,
        angleIncrement: Math.PI / ("WHAT WE DO".length*1.3),
        hasImage: false
    };

    function setLogoCanvasSize() {
        // Desired base size is 600px at >=1024px; smaller screens scale down
        const viewportWidth = window.innerWidth || 800;
        const targetCssSize = viewportWidth >= 1024 ? 600 : Math.max(120, Math.min(400, Math.floor(viewportWidth * 0.8)));
        logo.cssSize = targetCssSize;
        // Cap DPR on mobile: a 3x canvas redrawn every frame is costly while scrolling
        logo.dpr = Math.min(viewportWidth >= 1024 ? 3 : 2, Math.max(1, window.devicePixelRatio || 1));

        // Set backing store to cssSize * dpr for crispness
        logo.canvas.width = Math.floor(targetCssSize * logo.dpr);
        logo.canvas.height = Math.floor(targetCssSize * logo.dpr);
        logo.canvas.style.width = `${targetCssSize}px`;
        logo.canvas.style.height = `${targetCssSize}px`;

        // Normalize drawing to CSS pixels
        logo.ctx.setTransform(logo.dpr, 0, 0, logo.dpr, 0, 0);

        // Recompute metrics relative to 600px base
        const scale = targetCssSize / 600;
        logo.centerX = targetCssSize / 2;
        logo.centerY = targetCssSize / 2;
        logo.radius = 235 * scale;
        logo.fontSize = 80 * scale;
        logo.imgSize = 500 * scale;
    }

    // Only animate canvases that are on screen
    const visible = { logo: true, gallery: false };
    let rafId = null;

    // Rotation is time-based: increments are "per 60fps frame", scaled by real elapsed time,
    // so phones (60Hz / low-power 30Hz) and 120Hz desktops spin at the same speed
    let lastTime = null;
    let frameScale = 1;

    function drawRotatingText(now) {
        rafId = null;
        frameScale = lastTime === null ? 1 : Math.min(now - lastTime, 100) / (1000 / 60);
        lastTime = now;
        if (visible.logo) drawLogo();
        if (visible.gallery) drawGallery();
        if (visible.logo || visible.gallery) rafId = requestAnimationFrame(drawRotatingText);
    }

    function startLoop() {
        if (rafId === null) lastTime = null; // don't count time spent paused/offscreen
        if (rafId === null && (visible.logo || visible.gallery)) rafId = requestAnimationFrame(drawRotatingText);
    }

    const canvasObserver = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.target === canvasLogo) visible.logo = entry.isIntersecting;
            if (entry.target === canvasTextGallery) visible.gallery = entry.isIntersecting;
        });
        startLoop();
    }, { rootMargin: '100px' });
    canvasObserver.observe(canvasLogo);
    canvasObserver.observe(canvasTextGallery);

    function drawLogo() {
        // Clear using CSS pixel coords (transform already applied)
        logo.ctx.clearRect(0, 0, logo.cssSize, logo.cssSize);
        if (logo.hasImage && img.complete) {
            const imgSize = logo.imgSize || 500;
            logo.ctx.drawImage(img, logo.centerX - imgSize / 2, logo.centerY - imgSize / 2, imgSize, imgSize);
        }
        logo.ctx.font = `${logo.weight} ${logo.fontSize}px IBM Plex Sans`;
        logo.ctx.fillStyle = "#454545";
        logo.ctx.textAlign = "center";
        logo.ctx.textBaseline = "alphabetic";
        for (let i = 0; i < logo.text.length; i++) {
            const angle = i * logo.angleIncrement + logo.rotationAngle - Math.PI / 2;
            const x = logo.centerX + logo.radius * Math.cos(angle);
            const y = logo.centerY + logo.radius * Math.sin(angle);
            logo.ctx.save();
            logo.ctx.globalAlpha = 0.4; // Text opacity 
            logo.ctx.translate(x, y);
            logo.ctx.rotate(angle + Math.PI / 2);
            logo.ctx.fillText(logo.text[i], 0, 0);
            logo.ctx.restore();
        }
        logo.rotationAngle += 0.005 * frameScale;
    }

    function drawGallery() {
        textGallery.ctx.clearRect(0, 0, textGallery.canvas.width, textGallery.canvas.height);
        textGallery.ctx.font = `${textGallery.weight} ${textGallery.fontSize}px IBM Plex Sans`;
        textGallery.ctx.fillStyle = "#454545";
        textGallery.ctx.textAlign = "center";
        textGallery.ctx.textBaseline = "alphabetic";
        for (let i = 0; i < textGallery.text.length; i++) {
            const angle = i * textGallery.angleIncrement + textGallery.rotationAngle - Math.PI / 2;
            const x = textGallery.centerX + textGallery.radius * Math.cos(angle);
            const y = textGallery.centerY + textGallery.radius * Math.sin(angle);
            textGallery.ctx.save();
            textGallery.ctx.globalAlpha = 0.4; // Text opacity
            textGallery.ctx.translate(x, y);
            textGallery.ctx.rotate(angle + Math.PI / 2);
            textGallery.ctx.fillText(textGallery.text[i], 0, 0);
            textGallery.ctx.restore();
        }
        textGallery.rotationAngle += 0.0075 * frameScale;
    }

    function initLogoCanvas() {
        setLogoCanvasSize();
        drawLogo();
        drawGallery();
        startLoop();
    }

    img.onload = function() { initLogoCanvas(); };
    if (img.complete) { initLogoCanvas(); }

    // Resize handler to keep canvas responsive
    window.addEventListener('resize', () => {
        const prevSize = logo.cssSize;
        setLogoCanvasSize();
        // Avoid jump in rotation on resize; keep angle
    });
};

function SmoothScroll() {
    // Phones/tablets: plain native scroll, no ScrollSmoother at all
    if (isTouchDevice) {
        // Avoid ScrollTrigger recalculating when the mobile address bar shows/hides
        ScrollTrigger.config({ ignoreMobileResize: true });
        return;
    }

    document.querySelectorAll('.smooth-wrapper').forEach(wrapper => {
    const content = wrapper.querySelector('.smooth-content');
    ScrollSmoother.create({
      wrapper: wrapper,
      content: content,
      smooth: 1.5,
      effects: true,
      normalizeScroll: true
    });
  });
};

function PinningEffect() {
    // "We are" section: pin it and slide the images in one over another.
    // One timeline drives both the images and the title, so they stay in sync
    // and it works the same on any screen size (no hardcoded pixel offsets).
    const pinSection = document.querySelector(".pin-imgs-section");
    const pinImgsContainer = document.querySelector(".pin-imgs-container");
    const pinImgs = gsap.utils.toArray(".pin-img");
    const pinTitle = document.getElementById("pin-title");
    const pinTitles = ["Design", "Style", "Personality"];
    if (!pinSection || !pinImgsContainer || pinImgs.length < 2) return;

    // Every image except the first starts just below the container
    gsap.set(pinImgs.slice(1), { yPercent: 100 });

    let activeIndex = 0;
    function setTitle(index) {
        if (!pinTitle || index === activeIndex || !pinTitles[index]) return;
        activeIndex = index;
        pinTitle.textContent = pinTitles[index];
        pinTitle.classList.remove("animate-blurred-fade-in", "animate-duration-1000");
        void pinTitle.offsetWidth;
        pinTitle.classList.add("animate-blurred-fade-in", "animate-duration-1000");
    }

    const steps = pinImgs.length - 1;
    const tl = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: {
            // One viewport of scroll per image, plus a short hold on the last one
            ...holdSection(pinSection, () => window.innerHeight * (steps + 0.5)),
            scrub: 1,
            invalidateOnRefresh: true,
            onUpdate: (self) => {
                // Switch the title once an image is halfway in
                const progressInSteps = self.progress * (steps + 0.5);
                setTitle(Math.min(steps, Math.floor(progressInSteps + 0.5)));
            },
        },
    });

    pinImgs.slice(1).forEach((img) => {
        tl.to(img, { yPercent: 0, duration: 1 });
    });
    tl.to({}, { duration: 0.5 }); // hold on the last image
};

function ParallaxEffect() {
    const mediaQuery = window.matchMedia('(min-width: 1024px)');

    function killParallax() {
        ScrollTrigger.getAll().forEach((st) => {
            const triggerEl = st.trigger;
            if (triggerEl && (triggerEl.classList.contains('parallax-container') || triggerEl.classList.contains('parallax-img'))) {
                st.kill();
            }
        });
        gsap.set('.parallax-container, .parallax-img', { clearProps: 'x,y,transform' });
    }

    function initParallax() {
        if (!mediaQuery.matches) return;

        // Parallax for img containers
        gsap.utils.toArray('.parallax-container').forEach(container => {
            const yTransition = container.dataset.parallaxY !== undefined ? parseInt(container.dataset.parallaxY) : 0;
            const xTransition = container.dataset.parallaxX !== undefined ? parseInt(container.dataset.parallaxX) : 0;
            const startPoint = container.dataset.startPoint !== undefined ? container.dataset.startPoint : 'top bottom';

            gsap.to(container, {
                scrollTrigger: {
                    trigger: container,
                    toggleActions: 'play none reverse none',
                    start: startPoint,
                    end: 'bottom top',
                    scrub: 0.2,
                },
                y: -yTransition,
                x: xTransition,
                duration: 1,
                ease: 'none',
            });
        });

        // Parallax for img
        gsap.utils.toArray('.parallax-img').forEach(img => {
            const yTransition = img.dataset.parallaxY !== undefined ? parseInt(img.dataset.parallaxY) : 0;
            const xTransition = img.dataset.parallaxX !== undefined ? parseInt(img.dataset.parallaxX) : 0;
            const startPoint = img.dataset.startPoint !== undefined ? img.dataset.startPoint : 'top bottom';

            gsap.to(img, {
                scrollTrigger: {
                    trigger: img,
                    toggleActions: 'play none reverse none',
                    start: startPoint,
                    end: 'bottom top',
                    scrub: 0.2,
                },
                y: -yTransition,
                x: xTransition,
                duration: 1,
                ease: 'none',
            });
        });
    }

    // Initialize based on current viewport
    if (mediaQuery.matches) {
        initParallax();
    } else {
        killParallax();
    }

    // Toggle on breakpoint changes
    mediaQuery.addEventListener('change', (e) => {
        if (e.matches) {
            initParallax();
        } else {
            killParallax();
        }
    });
};

function ServiceCard() {
    const serviceCards = [
        {
            id: "rubber-base",
            service: "Rubber Base",
            src: "/pictures/service-menu-rubber-base.webp",
            description: "A flexible gel base that adds light support to natural nails and gives them a smooth, even finish.",
        },
        {
            id: "rubber-base+russian-manicure",
            service: "Rubber Base + Russian Manicure",
            src: "/pictures/service-menu-rubber-base-russian-manicure.webp",
            description: "Detailed cuticle care paired with a flexible gel overlay on your natural nails.",
        },
        {
            id: "polygel-full-set",
            service: "Polygel Full Set",
            src: "/pictures/service-menu-polygel-full-set.webp",
            description: "A sculpted set that adds length and gives you the shape you want with a lightweight feel.",
        },
        {
            id: "polygel-fill-in",
            service: "Polygel Fill-in",
            src: "/pictures/service-menu-polygel-fill-in.webp",
            description: "Refresh an existing polygel set by filling in new growth and rebalancing the shape.",
        },
        {
            id: "gel-x",
            service: "Gel X Extensions",
            src: "/pictures/service-menu-gel-x-extensions.webp",
            description: "Full-cover soft gel tips that add length with a smooth, lightweight finish.",
        },
        {
            id: "nail-art",
            service: "Nail Art",
            src: "/pictures/service-menu-nail-art.webp",
            description: "Add a personal touch with anything from minimalist accents to detailed custom designs.",
        },
        {
            id: "volcano-pedicure",
            service: "Luxury Volcano Spa Pedicure",
            src: "/pictures/service-menu-luxury-volcano-spa-pedicure.webp",
            description: "A bubbling soak, sugar exfoliation and a collagen cream mask, followed by extra massage time for your feet and lower legs.",
        },
        {
            id: "french-manicure",
            service: "French Manicure",
            src: "/pictures/service-menu-french-manicure.webp",
            description: "A sheer or neutral base with crisp white tips for a classic French finish.",
        },
        {
            id: "russian-manicure",
            service: "Russian Manicure",
            src: "/pictures/service-menu-russian-manicure.webp",
            description: "A dry manicure focused on precise cuticle work and a neat finish around each nail.",
        },
        {
            id: "acrylic-full-set",
            service: "Acrylic Full Set",
            src: "/pictures/service-menu-acrylic-full-set.webp",
            description: "A sculpted acrylic set that adds length and structure in your preferred shape.",
        },
        {
            id: "acrylic-fill-in",
            service: "Acrylic Fill-in",
            src: "/pictures/service-menu-acrylic-fill-in.webp",
            description: "Fill in new growth and restore the shape and balance of your existing acrylic set.",
        },
        {
            id: "builder-gel-full-set",
            service: "Builder Gel Full Set",
            src: "/pictures/service-menu-builder-gel-full-set.webp",
            description: "A structured builder gel set that adds support and creates a smooth, even finish.",
        },
        {
            id: "builder-gel-fill-in",
            service: "Builder Gel Fill-in",
            src: "/pictures/service-menu-builder-gel-fill-in.webp",
            description: "Refresh your existing builder gel set by filling new growth and restoring its structure.",
        },
        {
            id: "builder-gel+russian-manicure",
            service: "Builder Gel Full Set + Russian Manicure",
            src: "/pictures/service-menu-builder-gel-full-set-russian-manicure.webp",
            description: "A structured builder gel set paired with detailed dry cuticle care.",
        },
        {
            id: "luxury-manicure",
            service: "Luxury Manicure",
            src: "/pictures/service-menu-luxury-manicure.webp",
            description: "A Russian manicure with gel polish, plus exfoliation, a hand massage, a collagen mask and paraffin wax.",
        },
        {
            id: "basic-pedicure",
            service: "Classic Pedicure",
            src: "/pictures/service-menu-classic-pedicure.webp",
            description: "Start with a warm soak, then enjoy nail shaping, cuticle care, a light foot massage and polish.",
        },
        {
            id: "glow-collagen-pedicure",
            service: "Glow Collagen Pedicure",
            src: "/pictures/service-menu-glow-collagen-pedicure.webp",
            description: "A soak and exfoliation followed by a clay mask and moisturizing collagen socks, finished with polish.",
        },
        {
            id: "jelly-pedicure",
            service: "Deluxe Jelly Pedicure",
            src: "/pictures/service-menu-deluxe-jelly-pedicure.webp",
            description: "A sea-salt soak, scrub and mask, followed by a hot stone massage with warm candle oil, paraffin wax and polish.",
        }
    ];

    // Frame these two portrait originals in squares, without modifying the photos.
    const squareServicePhotos = new Set(['french-manicure', 'luxury-manicure']);
    const frameSquarePhoto = (img, sizes) => {
        img.className = `block mx-auto aspect-square object-cover rounded-2xl ${sizes}`;
        img.style.objectPosition = '50% 55%';
    };

    const createCard = (column, index) => {
        const card = document.createElement('div');
        card.className = 'bg-secondary flex flex-col justify-center items-center w-full p-0.5 rounded-2xl object-cover transition-transform duration-300 hover:scale-105 cursor-pointer';
        card.id = `${serviceCards[index].id}`;
        column.appendChild(card);
        const imgContainer = document.createElement('div');
        imgContainer.className = 'w-full lg:h-52 h-32 object-cover';
        card.appendChild(imgContainer);
        const img = document.createElement('img');
        img.className = 'w-full h-full rounded-2xl object-cover';
        if (squareServicePhotos.has(serviceCards[index].id)) {
            frameSquarePhoto(img, 'w-full max-w-32 lg:max-w-52');
        }
        img.src = serviceCards[index].src;
        img.alt = "Service image";
        imgContainer.appendChild(img);
        const span = document.createElement('span');
        span.className = 'text-center text-paragraph-small my-2';
        span.textContent = serviceCards[index].service;
        card.appendChild(span);
        card.addEventListener("click", () => {
            createModal(serviceCards[index]);
        });
    };

    const leftColumn = document.querySelector('.column-1');
    if (!leftColumn) return;
    for (let i = 0; i < 6; i++) {
        createCard(leftColumn, i);
    }

    const middleColumn = document.querySelector('.column-2');
    if (!middleColumn) return;
    for (let i = 6; i < 12; i++) {
        createCard(middleColumn, i);
    }

    const rightColumn = document.querySelector('.column-3');
    if (!rightColumn) return;
    for (let i = 12; i < 18; i++) {
        createCard(rightColumn, i);
    }

    const booksyServiceVariants = {
        "rubber-base": 17552058,
        "rubber-base+russian-manicure": 17617641,
        "polygel-full-set": 17552063,
        "polygel-fill-in": 17552064,
        "gel-x": 17552065,
        "volcano-pedicure": 17552076,
        "russian-manicure": 17552055,
        "acrylic-full-set": 17552053,
        "acrylic-fill-in": 17552060,
        "builder-gel-full-set": 17552061,
        "builder-gel-fill-in": 17552062,
        "builder-gel+russian-manicure": 17811699,
        "luxury-manicure": 18008179,
        "basic-pedicure": 22791899,
        "glow-collagen-pedicure": 17552069,
        "jelly-pedicure": 17552073
    };
    const booksyProfile = "https://booksy.com/en-us/1405351_debh-nails_nail-salon_21078_louisville";

    const createModal = (serviceCard) => {
        // Overlay to close the modal
        const overlay = document.createElement('div');
        overlay.className = 'fixed inset-0 bg-black/30 z-20 backdrop-blur-6px -webkit-backdrop-blur-6px animate-expand-vertically';
        
        const modal = document.createElement('div');
        modal.className = 'expanded-card';        
        const modalDiv = document.createElement('div');
        modalDiv.className = 'flex flex-col lg:w-full w-2/3 p-0.5 rounded-2xl bg-gradient-to-tr from-primary to-secondary';
        modal.appendChild(modalDiv);
        const imgContainer = document.createElement('div');
        imgContainer.className = 'w-full h-96';
        modalDiv.appendChild(imgContainer);
        const img = document.createElement('img');
        img.className = 'w-full h-full rounded-2xl object-cover';
        if (squareServicePhotos.has(serviceCard.id)) {
            imgContainer.className = 'w-full';
            frameSquarePhoto(img, 'w-full max-w-96');
        }
        img.src = serviceCard.src;
        img.alt = "Service image";
        imgContainer.appendChild(img);
        const textContainer = document.createElement('div');
        textContainer.className = 'flex flex-col justify-center items-center w-full h-1/2 gap-2 px-2';
        const title = document.createElement('span');
        title.className = 'text-center text-h3 my-2';
        title.textContent = serviceCard.service;
        textContainer.appendChild(title);
        const description = document.createElement('p');
        description.className = 'text-paragraph text-center my-2';
        description.textContent = serviceCard.description;
        textContainer.appendChild(description);
        const serviceVariant = booksyServiceVariants[serviceCard.id];
        const bookingLink = document.createElement('a');
        bookingLink.href = serviceVariant
            ? `${booksyProfile}?do=open-widget&variantId=${serviceVariant}#ba_s=jld_1`
            : `${booksyProfile}#ba_s=sh_1`;
        bookingLink.className = 'mx-auto my-4 inline-flex min-h-11 items-center justify-center rounded-full bg-white px-4 py-2 text-center text-sm font-semibold text-black focus-visible:outline-2 focus-visible:outline-offset-2';
        bookingLink.textContent = serviceVariant ? 'Book This Service' : 'View Services on Booksy';
        if (serviceVariant) {
            bookingLink.setAttribute('aria-label', `Book ${serviceCard.service} on Booksy`);
        }
        bookingLink.addEventListener('click', (event) => event.stopPropagation());
        textContainer.appendChild(bookingLink);
        modalDiv.appendChild(textContainer);

        overlay.appendChild(modal);
        document.body.appendChild(overlay);

        overlay.addEventListener('click', () => {
            modal.remove();
            overlay.remove();
        });
    };
};

function ServicesScroll() {
    // Pin the services grid; side columns travel up while the middle one travels down.
    // One timeline drives all three so they start and finish together.
    const servicesSection = document.querySelector(".services-section");
    if (!servicesSection) return;
    const sideCols = gsap.utils.toArray(".column-1, .column-3");
    const middleCol = document.querySelector(".column-2");
    if (!sideCols.length || !middleCol) return;

    // How far a column sticks out of the pinned section (measured live, so it survives resizes/font loads)
    const overflowOf = (col) => Math.max(0, col.offsetHeight - servicesSection.clientHeight);
    const maxOverflow = () => Math.max(overflowOf(middleCol), ...sideCols.map(overflowOf));

    const tl = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: {
            // Scroll ~2px per px of movement, but never less than 3/4 of a screen so it doesn't feel abrupt
            ...holdSection(servicesSection, () => Math.max(maxOverflow() * 2, window.innerHeight * 0.75)),
            scrub: 0.6,
            invalidateOnRefresh: true,
        },
    });

    // Middle column is bottom-aligned (self-end), so it moves down to reveal its top
    tl.fromTo(middleCol, { y: 0 }, { y: () => overflowOf(middleCol) }, 0);
    sideCols.forEach((col) => {
        tl.fromTo(col, { y: 0 }, { y: () => -overflowOf(col) }, 0);
    });
};

function Gallery() {
    const galleryImages = [
        {
            id: "1",
            src: "/pictures/gallery-1.webp",
            alt: "Gallery Image 1",
        },
        {
            id: "2",
            src: "/pictures/gallery-2.webp",
            alt: "Gallery Image 2",
        },
        {
            id: "3",
            src: "/pictures/gallery-3.webp",
            alt: "Gallery Image 3",
        },
        {
            id: "4",
            src: "/pictures/gallery-4.webp",
            alt: "Gallery Image 4",
        },
        {
            id: "5",
            src: "/pictures/gallery-5.webp",
            alt: "Gallery Image 5",
        },
        {
            id: "6",
            src: "/pictures/gallery-6.webp",
            alt: "Gallery Image 6",
        },
        {
            id: "7",
            src: "/pictures/gallery-7.webp",
            alt: "Gallery Image 7",
        },
        {
            id: "8",
            src: "/pictures/gallery-8.webp",
            alt: "Gallery Image 8",
        },
        {
            id: "9",
            src: "/pictures/gallery-9.webp",
            alt: "Gallery Image 9",
        },
        {
            id: "10",
            src: '/pictures/gallery-10.webp',
            alt: "Gallery Image 10",
        },
    ];
    const galleryTrack = document.querySelector(".gallery-track");
    // Only index.html has the gallery
    if (!galleryTrack) return;

    // One track holding the images twice. The CSS animation moves it exactly -50%,
    // where the second copy sits where the first one started, so the loop is seamless.
    // Each image uses margin-right (not gap) so both halves are exactly the same width.
    const fragment = document.createDocumentFragment();
    [...galleryImages, ...galleryImages].forEach((image, i) => {
        const img = document.createElement('img');
        img.className = 'w-48 h-48 lg:w-80 lg:h-80 mr-4 object-cover shrink-0';
        img.src = image.src;
        img.alt = i < galleryImages.length ? image.alt : ''; // duplicates are decorative
        img.decoding = 'async';
        fragment.appendChild(img);
    });
    galleryTrack.appendChild(fragment);

    // Pause the animation while the carousel is off screen
    new IntersectionObserver(([entry]) => {
        galleryTrack.style.animationPlayState = entry.isIntersecting ? 'running' : 'paused';
    }).observe(galleryTrack.parentElement);
};

function AutoplayVideos() {
    // Mobile browsers only autoplay muted + playsinline videos, and some still block it
    // (iOS Low Power Mode, data saver...). Strategy:
    //  1. Play from JS when a video is on screen, pause it when it leaves (saves battery).
    //  2. If the browser refuses, show a play button on the video.
    //  3. The first tap anywhere on the page unlocks playback for all on-screen videos.
    const videos = [...document.querySelectorAll('video[autoplay]')];
    if (!videos.length) return;

    const onScreen = new Set();
    let blocked = false;

    const showButton = (video, show) => {
        const btn = video.parentElement.querySelector('.video-play-btn');
        if (btn) btn.hidden = !show;
    };

    const tryPlay = (video) => {
        video.muted = true; // must be set as a property too for autoplay policies
        const p = video.play();
        if (!p) return;
        p.then(() => showButton(video, false))
         .catch(() => {
             blocked = true;
             showButton(video, true);
         });
    };

    videos.forEach((video) => {
        // Play button shown only if autoplay is blocked
        video.parentElement.classList.add('relative');
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'video-play-btn absolute inset-0 m-auto w-16 h-16 rounded-full bg-black/40 text-white text-2xl flex items-center justify-center';
        btn.setAttribute('aria-label', 'Play video');
        btn.textContent = '\u25B6';
        btn.hidden = true;
        btn.addEventListener('click', () => tryPlay(video));
        video.parentElement.appendChild(btn);

        // Keep the play button in sync if playback starts/stops for any reason
        video.addEventListener('playing', () => showButton(video, false));
    });

    const observer = new IntersectionObserver((entries) => {
        entries.forEach(({ target: video, isIntersecting }) => {
            if (isIntersecting) {
                onScreen.add(video);
                tryPlay(video);
            } else {
                onScreen.delete(video);
                video.pause();
            }
        });
    }, { threshold: 0.25 });
    videos.forEach((video) => observer.observe(video));

    // A real tap counts as a user gesture: retry every on-screen video once it happens
    const unlock = () => {
        if (!blocked) return;
        onScreen.forEach(tryPlay);
    };
    document.addEventListener('touchend', unlock, { passive: true });
    document.addEventListener('click', unlock);
}
