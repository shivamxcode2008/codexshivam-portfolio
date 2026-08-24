const canvas = document.getElementById("scroll-canvas");
const context = canvas.getContext("2d");

const frameCount = 240;
const images = new Array(frameCount);
const loadedFrames = new Set();

const state = {
    targetFrame: 0,
    currentFrame: 0, // float value for smooth interpolation
    lastDrawnFrame: -1,
    maxScrollTop: 0
};

let isRendering = false;

const currentFramePath = index => `frames/frame_${index.toString().padStart(6, '0')}.jpg`;

// 9. Cache layout metrics to avoid DOM querying in scroll
function updateLayoutMetrics() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    state.maxScrollTop = document.documentElement.scrollHeight - window.innerHeight;
    state.lastDrawnFrame = -1; // force redraw on resize
    startRenderLoop();
}

window.addEventListener('resize', updateLayoutMetrics);
if (window.ResizeObserver) {
    const ro = new ResizeObserver(() => updateLayoutMetrics());
    ro.observe(document.documentElement);
}

// 6 & 7: Sequential preloading with image.decode()
async function preloadImages() {
    for (let i = 0; i < frameCount; i++) {
        const img = new Image();
        img.src = currentFramePath(i);
        
        try {
            await img.decode(); // Decodes before adding, preventing render stutter
            images[i] = img;
            loadedFrames.add(i);
            
            if (i === 0) {
                updateLayoutMetrics(); // Initializes size and starts render loop
            } else if (!isRendering) {
                // If a new frame loads while idle, force a redraw in case it's a better fit
                state.lastDrawnFrame = -1; 
                startRenderLoop();
            }
        } catch (e) {
            console.error(`Failed to load/decode frame ${i}`, e);
        }
    }
}

// Start preloading immediately
preloadImages();

// 2, 9: Lightweight, passive scroll handler
window.addEventListener('scroll', () => {
    if (state.maxScrollTop <= 0) return;
    
    const scrollTop = document.documentElement.scrollTop || document.body.scrollTop;
    const scrollFraction = scrollTop / state.maxScrollTop;
    
    // 4, 13: Calculate target frame (float)
    state.targetFrame = Math.min(
        frameCount - 1,
        Math.max(0, scrollFraction * (frameCount - 1))
    );
    
    startRenderLoop();
}, { passive: true });

// 5: Fallback to nearest loaded frame
function getNearestLoadedFrame(targetInt) {
    if (loadedFrames.has(targetInt)) return targetInt;
    
    let offset = 1;
    while (targetInt - offset >= 0 || targetInt + offset < frameCount) {
        if (targetInt - offset >= 0 && loadedFrames.has(targetInt - offset)) return targetInt - offset;
        if (targetInt + offset < frameCount && loadedFrames.has(targetInt + offset)) return targetInt + offset;
        offset++;
    }
    
    return 0; 
}

function startRenderLoop() {
    if (!isRendering) {
        isRendering = true;
        requestAnimationFrame(renderLoop);
    }
}

// 3, 10: Centralized requestAnimationFrame render loop
function renderLoop() {
    // 4: Smooth Apple-style interpolation factor
    const smoothingFactor = 0.2; 
    
    if (Math.abs(state.targetFrame - state.currentFrame) > 0.005) {
        state.currentFrame += (state.targetFrame - state.currentFrame) * smoothingFactor;
    } else {
        state.currentFrame = state.targetFrame;
    }
    
    const frameToDrawInt = Math.round(state.currentFrame);
    
    // 10: Only redraw if the integer frame actually changes
    if (frameToDrawInt !== state.lastDrawnFrame) {
        const actualFrameInt = getNearestLoadedFrame(frameToDrawInt);
        
        if (loadedFrames.has(actualFrameInt)) {
            const img = images[actualFrameInt];
            
            context.clearRect(0, 0, canvas.width, canvas.height);
            
            // 12: Maintain exact cover calculation
            const scale = Math.max(canvas.width / img.width, canvas.height / img.height);
            const drawWidth = img.width * scale;
            const drawHeight = img.height * scale;
            const offsetX = (canvas.width - drawWidth) / 2;
            const offsetY = (canvas.height - drawHeight) / 2;
        
            context.drawImage(img, offsetX, offsetY, drawWidth, drawHeight);
            
            state.lastDrawnFrame = frameToDrawInt;
        }
    }
    
    // 8: Loop stops when current frame matches target exactly
    if (state.currentFrame !== state.targetFrame) {
        requestAnimationFrame(renderLoop);
    } else {
        isRendering = false;
    }
}

// ==========================================
// CODEXSHIVAM DEVELOPER OS SYSTEMS
// ==========================================

// 1. BOOT SEQUENCE
window.addEventListener('load', () => {
    const bootScreen = document.getElementById('boot-screen');
    if (bootScreen) {
        setTimeout(() => {
            bootScreen.classList.add('hidden');
            setTimeout(() => {
                bootScreen.style.display = 'none';
            }, 500);
        }, 1200); // 1.2s cinematic delay
    }
});


// 3. INTERSECTION OBSERVER FOR SCROLL REVEALS
const observerOptions = {
    root: null,
    rootMargin: '0px',
    threshold: 0.15
};

const observer = new IntersectionObserver((entries, observer) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            entry.target.classList.add('in-view');
            // Stop observing once revealed for better performance
            observer.unobserve(entry.target);
        }
    });
}, observerOptions);

document.querySelectorAll('.reveal-on-scroll').forEach(el => {
    observer.observe(el);
});
