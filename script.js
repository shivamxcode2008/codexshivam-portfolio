const canvas = document.getElementById("scroll-canvas");
const context = canvas.getContext("2d");

const frameCount = 240;
const images = new Array(frameCount);
const loadedFrames = new Set();
const loadingFrames = new Set(); // Track frames currently downloading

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

// ADAPTIVE FRAME LOADER
const maxConcurrentLoads = 5;
const loadWindow = 15; // Load 15 frames ahead and behind
const sparseInterval = 20; // Every 20th frame for skeleton

function manageFrameLoading() {
    if (loadingFrames.size >= maxConcurrentLoads) return;

    const targetInt = Math.round(state.targetFrame);
    const queue = [];

    // 1. Prioritize frames immediately around target
    for (let i = Math.max(0, targetInt - loadWindow); i <= Math.min(frameCount - 1, targetInt + loadWindow); i++) {
        if (!loadedFrames.has(i) && !loadingFrames.has(i)) {
            queue.push(i);
        }
    }

    // 2. Add sparse skeleton frames if queue has room
    if (queue.length === 0) {
        for (let i = 0; i < frameCount; i += sparseInterval) {
            if (!loadedFrames.has(i) && !loadingFrames.has(i)) {
                queue.push(i);
            }
        }
    }

    if (queue.length === 0) return;

    // Sort queue by distance from current target frame
    queue.sort((a, b) => Math.abs(a - targetInt) - Math.abs(b - targetInt));

    // Dispatch loads
    while (loadingFrames.size < maxConcurrentLoads && queue.length > 0) {
        const frameIndex = queue.shift();
        loadFrame(frameIndex);
    }
}

function loadFrame(index) {
    loadingFrames.add(index);
    const img = new Image();
    
    img.onload = () => {
        images[index] = img;
        loadedFrames.add(index);
        loadingFrames.delete(index);
        
        if (index === 0) {
            updateLayoutMetrics(); // Initializes size and starts render loop
        } else if (!isRendering) {
            // Force redraw if a better frame loaded while idle
            state.lastDrawnFrame = -1; 
            startRenderLoop();
        }
        
        // Trigger next loads
        manageFrameLoading();
    };
    
    img.onerror = () => {
        loadingFrames.delete(index);
        console.warn(`Failed to load frame ${index}`);
        manageFrameLoading();
    };

    img.src = currentFramePath(index);
}

// Initial load: ensure Frame 0 loads immediately, then start adaptive loading
loadFrame(0);
manageFrameLoading();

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
    
    manageFrameLoading(); // dynamically load newly required frames

    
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
            
            // Trigger cinematic showcase if it's a project card
            if (entry.target.classList.contains('work-card')) {
                const projectId = entry.target.getAttribute('data-project');
                if (projectId) triggerShowcaseAnimation(projectId);
            }

            // Stop observing once revealed for better performance
            observer.unobserve(entry.target);
        }
    });
}, observerOptions);

document.querySelectorAll('.reveal-on-scroll, .reveal-scale, .reveal-blur, .reveal-clip').forEach(el => {
    observer.observe(el);
});

// ==========================================
// SPA ROUTING & VIEW TRANSITIONS
// ==========================================

function transitionTo(targetId, updateHistory = true) {
    const currentActive = document.querySelector('.view.active');
    const targetView = document.getElementById(targetId);
    
    if (!targetView || currentActive === targetView) return;

    if (updateHistory) {
        history.pushState({ viewId: targetId }, '', `#${targetId.replace('view-', '')}`);
    }

    // Update global nav active state
    document.querySelectorAll('.nav-link').forEach(link => {
        if (link.getAttribute('data-target') === targetId) {
            link.classList.add('active');
        } else {
            link.classList.remove('active');
        }
    });

    // Fade out current
    if (currentActive) {
        currentActive.style.opacity = '0';
        currentActive.style.transform = 'scale(0.98)';
        currentActive.style.pointerEvents = 'none';
    }

    setTimeout(() => {
        if (currentActive) {
            currentActive.classList.remove('active');
            currentActive.style = ''; // clear inline styles
            currentActive.style.display = 'none';
        }
        
        // Reset scroll position
        window.scrollTo(0, 0);

        // Prep new view
        targetView.style.display = 'block';
        // Force reflow
        void targetView.offsetWidth;

        // Fade in target
        targetView.classList.add('active');
        
        // Re-trigger intersection observer
        targetView.querySelectorAll('.reveal-on-scroll, .reveal-scale, .reveal-blur, .reveal-clip').forEach(el => {
            el.classList.remove('in-view');
            observer.observe(el);
        });

        // Trigger custom project preview animations
        if (targetId === 'view-studyos') playStudyOsPreview();
        else if (targetId === 'view-jarvis') playJarvisPreview();
        else if (targetId === 'view-replyflow') playReplyFlowPreview();
        
    }, 400); // 0.4s fade out
}

// Initial hide of inactive views
document.querySelectorAll('.view').forEach(view => {
    if (!view.classList.contains('active')) {
        view.style.display = 'none';
    }
});

document.querySelectorAll('.nav-link, .back-link').forEach(link => {
    link.addEventListener('click', (e) => {
        e.preventDefault();
        const targetId = link.getAttribute('data-target');
        if(targetId) transitionTo(targetId);
    });
});

window.addEventListener('popstate', (e) => {
    if (e.state && e.state.viewId) {
        transitionTo(e.state.viewId, false);
    } else {
        transitionTo('view-home', false);
    }
});

// Set initial history state
if (!history.state) {
    history.replaceState({ viewId: 'view-home' }, '', '#home');
}

// ==========================================
// CINEMATIC PROJECT PREVIEWS (5-6s sequences)
// ==========================================

function playStudyOsPreview() {
    const container = document.getElementById('preview-studyos');
    if (!container || container.dataset.played) return;
    container.dataset.played = 'true';
    container.innerHTML = '';

    const text = document.createElement('div');
    text.className = 'preview-text';
    container.appendChild(text);

    // Sequence
    setTimeout(() => { text.textContent = "SYSTEM INITIALIZING..."; text.classList.add('active'); }, 500);
    setTimeout(() => { text.classList.remove('active'); }, 1500);
    
    setTimeout(() => { text.textContent = "STUDYOS // CORE"; text.classList.add('active'); }, 2000);
    setTimeout(() => { text.classList.remove('active'); }, 3000);

    setTimeout(() => {
        // Construct dashboard
        const box1 = document.createElement('div');
        box1.className = 'preview-box';
        box1.style.cssText = 'width: 20%; height: 60%; left: 10%; top: 20%;';
        
        const box2 = document.createElement('div');
        box2.className = 'preview-box';
        box2.style.cssText = 'width: 50%; height: 60%; right: 10%; top: 20%;';
        
        container.appendChild(box1);
        container.appendChild(box2);
        
        // reflow
        void box1.offsetWidth;
        box1.classList.add('active');
        setTimeout(() => box2.classList.add('active'), 400);
    }, 3500);

    setTimeout(() => {
        text.textContent = "SYSTEM READY";
        text.style.top = '10%';
        text.classList.add('active');
    }, 5000);
}

function playJarvisPreview() {
    const container = document.getElementById('preview-jarvis');
    if (!container || container.dataset.played) return;
    container.dataset.played = 'true';
    container.innerHTML = '';

    const text = document.createElement('div');
    text.className = 'preview-text';
    container.appendChild(text);

    setTimeout(() => { text.textContent = "BOOT SEQUENCE INITIATED"; text.classList.add('active'); }, 500);
    setTimeout(() => { text.classList.remove('active'); }, 1500);
    
    setTimeout(() => { text.textContent = "JARVIS CORE INITIALIZING"; text.classList.add('active'); }, 2000);
    setTimeout(() => { text.classList.remove('active'); }, 3000);

    setTimeout(() => {
        const circle = document.createElement('div');
        circle.className = 'preview-box';
        circle.style.cssText = 'width: 150px; height: 150px; border-radius: 50%; border: 2px solid var(--c-cyan); display:flex; align-items:center; justify-content:center; font-family:var(--f-mono); font-size:10px; color:var(--c-cyan);';
        circle.textContent = "AI_CORE";
        container.appendChild(circle);
        void circle.offsetWidth;
        circle.classList.add('active');
    }, 3500);

    setTimeout(() => {
        text.textContent = "AUTOMATION READY";
        text.style.bottom = '20%';
        text.classList.add('active');
    }, 5000);
}

function playReplyFlowPreview() {
    const container = document.getElementById('preview-replyflow');
    if (!container || container.dataset.played) return;
    container.dataset.played = 'true';
    container.innerHTML = '';

    const text = document.createElement('div');
    text.className = 'preview-text';
    text.style.fontSize = '1.2rem';
    container.appendChild(text);

    setTimeout(() => { text.textContent = "INPUT SIGNAL // HINGLISH DETECTED"; text.classList.add('active'); }, 500);
    setTimeout(() => { text.classList.remove('active'); }, 2000);
    
    setTimeout(() => { 
        text.style.filter = 'blur(5px)'; 
        text.textContent = "LANGUAGE PROCESSING..."; 
        text.classList.add('active'); 
    }, 2500);
    
    setTimeout(() => { 
        text.style.filter = 'blur(0)'; 
    }, 3500);
    
    setTimeout(() => { text.classList.remove('active'); }, 4500);

    setTimeout(() => {
        text.textContent = "REPLYFLOW ONLINE";
        text.classList.add('active');
    }, 5000);
}

// ==========================================
// SHOWCASE CINEMATIC TRIGGERS (PROJECT CARDS)
// ==========================================
function triggerShowcaseAnimation(projectId) {
    const showcase = document.getElementById(`showcase-${projectId}`);
    if (!showcase || showcase.dataset.played) return;
    showcase.dataset.played = 'true';

    if (projectId === 'studyos') {
        const percent = showcase.querySelector('.sos-percent');
        const counter = showcase.querySelector('.sos-counter');
        const barFill = showcase.querySelector('.c-bar-fill');
        const tasks = showcase.querySelectorAll('.c-task');

        setTimeout(() => {
            barFill.style.width = '85%';
            let p = 0;
            const pInt = setInterval(() => {
                p += 5;
                percent.textContent = p + '%';
                if (p >= 85) clearInterval(pInt);
            }, 50);

            let c = 0;
            const cInt = setInterval(() => {
                c += 1;
                counter.textContent = c;
                if (c >= 5) clearInterval(cInt);
            }, 150);
        }, 1000);

        setTimeout(() => {
            if (tasks.length >= 3) {
                tasks[1].classList.remove('active');
                tasks[1].classList.add('done');
                tasks[2].classList.remove('pending');
                tasks[2].classList.add('active');
            }
        }, 2500);
    } 
    else if (projectId === 'jarvis') {
        const app = showcase.querySelector('.jrv-app');
        const type = showcase.querySelector('.j-type');
        const cursor = showcase.querySelector('.j-cursor');
        const aiMsg = showcase.querySelector('.j-msg.ai');
        const cards = showcase.querySelector('.j-cards');
        const log = showcase.querySelectorAll('.j-log')[1];

        setTimeout(() => {
            const text = "EXTRACT_INVOICE_DATA()";
            let i = 0;
            const interval = setInterval(() => {
                if (i < text.length) {
                    type.textContent += text.charAt(i);
                    i++;
                } else {
                    clearInterval(interval);
                    cursor.style.display = 'none';
                    app.classList.add('thinking');
                    log.textContent = "[SYS] Processing vision data...";
                    log.classList.add('highlight');
                    
                    setTimeout(() => {
                        app.classList.remove('thinking');
                        aiMsg.textContent = "Data extracted. 3 items found.";
                        aiMsg.classList.add('visible');
                        cards.classList.add('visible');
                        log.textContent = "[SYS] Task complete.";
                        log.classList.remove('highlight');
                    }, 2000);
                }
            }, 50);
        }, 1000);
    }
    else if (projectId === 'replyflow') {
        const inputContainer = showcase.querySelector('.rf-input');
        const typing = showcase.querySelector('.rf-typing');
        const cursor = showcase.querySelector('.rf-cursor');
        const btn = showcase.querySelector('.rf-convert-btn');
        const morph = showcase.querySelector('.rf-morph');
        const actions = showcase.querySelector('.rf-actions');

        setTimeout(() => {
            inputContainer.classList.add('focused');
            cursor.classList.add('visible');
            const text = "kal meeting hai kya?";
            let i = 0;
            const interval = setInterval(() => {
                if (i < text.length) {
                    typing.textContent += text.charAt(i);
                    i++;
                } else {
                    clearInterval(interval);
                    inputContainer.classList.remove('focused');
                    cursor.classList.remove('visible');
                    
                    setTimeout(() => {
                        btn.classList.add('loading');
                        
                        setTimeout(() => {
                            btn.classList.remove('loading');
                            morph.textContent = "Is there a meeting scheduled for tomorrow?";
                            morph.classList.add('visible');
                            actions.classList.add('visible');
                        }, 1500);
                    }, 500);
                }
            }, 50);
        }, 1000);
    }
}
