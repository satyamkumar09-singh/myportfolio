import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';

// Configuration
let config = {};
let scene, camera, renderer, composer;
let character, ground;
let characterZ = 50;
let targetZ = 0;
let cameraRotation = 0;
let mouseX = 0, mouseY = 0;
let isMouseDown = false;
let scrollProgress = 0;
let currentZone = 0;

const zones = [
    { name: 'Introduction', start: 0, end: -25 },
    { name: 'About Me', start: -25, end: -65 },
    { name: 'Experience', start: -65, end: -115 },
    { name: 'Projects', start: -115, end: -175 },
    { name: 'Skills', start: -175, end: -225 },
    { name: 'Education', start: -225, end: -265 },
    { name: 'Contact', start: -265, end: -300 }
];

// Path function
function getPathX(z) {
    return Math.sin(z * 0.05) * 12 + Math.sin(z * 0.02) * 5;
}

// Create anime material
function createAnimeMaterial(color) {
    const material = new THREE.MeshToonMaterial({
        color: color,
        gradientMap: createGradientMap()
    });
    return material;
}

function createGradientMap() {
    const colors = new Uint8Array(3);
    colors[0] = 0;
    colors[1] = 128;
    colors[2] = 255;
    
    const gradientMap = new THREE.DataTexture(colors, colors.length, 1, THREE.RedFormat);
    gradientMap.needsUpdate = true;
    return gradientMap;
}

// Add outline to mesh
function addOutline(mesh, thickness = 0.02) {
    const outlineMaterial = new THREE.MeshBasicMaterial({
        color: 0x000000,
        side: THREE.BackSide
    });
    
    const outlineMesh = mesh.clone();
    outlineMesh.material = outlineMaterial;
    outlineMesh.scale.multiplyScalar(1 + thickness);
    
    const group = new THREE.Group();
    group.add(mesh);
    group.add(outlineMesh);
    
    return group;
}

// Create character
function createCharacter() {
    const characterGroup = new THREE.Group();
    
    // Body (coral suit)
    const bodyGeometry = new THREE.BoxGeometry(0.8, 1.2, 0.4);
    const bodyMaterial = createAnimeMaterial(0xff7675);
    const body = new THREE.Mesh(bodyGeometry, bodyMaterial);
    body.position.y = 0.6;
    
    // Head (light skin)
    const headGeometry = new THREE.SphereGeometry(0.35, 16, 16);
    const headMaterial = createAnimeMaterial(0xffdcb6);
    const head = new THREE.Mesh(headGeometry, headMaterial);
    head.position.y = 1.5;
    
    // Backpack (yellow)
    const backpackGeometry = new THREE.BoxGeometry(0.6, 0.8, 0.3);
    const backpackMaterial = createAnimeMaterial(0xfdcb6e);
    const backpack = new THREE.Mesh(backpackGeometry, backpackMaterial);
    backpack.position.set(0, 0.7, -0.35);
    
    // Pants (dark)
    const pantsGeometry = new THREE.BoxGeometry(0.8, 0.8, 0.4);
    const pantsMaterial = createAnimeMaterial(0x2d3436);
    const pants = new THREE.Mesh(pantsGeometry, pantsMaterial);
    pants.position.y = -0.2;
    
    // Arms
    const armGeometry = new THREE.BoxGeometry(0.2, 0.8, 0.2);
    const armMaterial = createAnimeMaterial(0xff7675);
    const leftArm = new THREE.Mesh(armGeometry, armMaterial);
    leftArm.position.set(-0.5, 0.6, 0);
    const rightArm = new THREE.Mesh(armGeometry, armMaterial);
    rightArm.position.set(0.5, 0.6, 0);
    
    // Legs
    const legGeometry = new THREE.BoxGeometry(0.3, 0.8, 0.3);
    const legMaterial = createAnimeMaterial(0x2d3436);
    const leftLeg = new THREE.Mesh(legGeometry, legMaterial);
    leftLeg.position.set(-0.25, -0.8, 0);
    const rightLeg = new THREE.Mesh(legGeometry, legMaterial);
    rightLeg.position.set(0.25, -0.8, 0);
    
    characterGroup.add(body, head, backpack, pants, leftArm, rightArm, leftLeg, rightLeg);
    
    // Add outline to entire character
    const outlinedCharacter = addOutline(characterGroup, 0.02);
    outlinedCharacter.scale.set(1.5, 1.5, 1.5);
    
    return outlinedCharacter;
}

// Create ground
function createGround() {
    const geometry = new THREE.PlaneGeometry(40, 320, 100, 800);
    const material = createAnimeMaterial(0x2ecc71);
    
    const vertices = geometry.attributes.position.array;
    for (let i = 0; i < vertices.length; i += 3) {
        const x = vertices[i];
        const z = vertices[i + 1];
        const pathX = getPathX(-z);
        vertices[i] = x + pathX;
    }
    geometry.attributes.position.needsUpdate = true;
    geometry.computeVertexNormals();
    
    const ground = new THREE.Mesh(geometry, material);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -1.5;
    
    return ground;
}

// Zone 1: Intro
function createIntroZone() {
    const group = new THREE.Group();
    
    // Platform
    const platformGeometry = new THREE.CylinderGeometry(5, 5, 0.5, 32);
    const platformMaterial = createAnimeMaterial(0x3498db);
    const platform = new THREE.Mesh(platformGeometry, platformMaterial);
    platform.position.set(getPathX(0), -1.2, 0);
    group.add(addOutline(platform, 0.03));
    
    // Cyan ring with wave animation
    const ringGeometry = new THREE.TorusGeometry(3, 0.3, 16, 100);
    const ringMaterial = createAnimeMaterial(0x00d4ff);
    const ring = new THREE.Mesh(ringGeometry, ringMaterial);
    ring.position.set(getPathX(-10), 2, -10);
    ring.rotation.x = Math.PI / 2;
    ring.userData.animate = (time) => {
        ring.position.y = 2 + Math.sin(time * 2) * 0.5;
        ring.rotation.z = time * 0.5;
    };
    group.add(addOutline(ring, 0.03));
    
    return group;
}

// Zone 2: About (trees and orbs)
function createAboutZone() {
    const group = new THREE.Group();
    
    // 12 trees
    for (let i = 0; i < 12; i++) {
        const tree = new THREE.Group();
        
        const trunkGeometry = new THREE.CylinderGeometry(0.3, 0.4, 3, 8);
        const trunkMaterial = createAnimeMaterial(0x8B4513);
        const trunk = new THREE.Mesh(trunkGeometry, trunkMaterial);
        
        const leavesGeometry = new THREE.SphereGeometry(1.5, 8, 8);
        const leavesMaterial = createAnimeMaterial(0x27ae60);
        const leaves = new THREE.Mesh(leavesGeometry, leavesMaterial);
        leaves.position.y = 2.5;
        
        tree.add(trunk, leaves);
        
        const angle = (i / 12) * Math.PI * 2;
        const radius = 8 + Math.random() * 4;
        const z = -45 + (i * 3.3);
        const pathX = getPathX(z);
        
        tree.position.set(pathX + Math.cos(angle) * radius, -1.5, z);
        group.add(addOutline(tree, 0.03));
    }
    
    // 25 green orbs
    for (let i = 0; i < 25; i++) {
        const orbGeometry = new THREE.SphereGeometry(0.3, 16, 16);
        const orbMaterial = createAnimeMaterial(0x2ecc71);
        const orb = new THREE.Mesh(orbGeometry, orbMaterial);
        
        const z = -25 - Math.random() * 40;
        const pathX = getPathX(z);
        orb.position.set(
            pathX + (Math.random() - 0.5) * 15,
            Math.random() * 3,
            z
        );
        
        orb.userData.animate = (time) => {
            orb.position.y += Math.sin(time * 2 + i) * 0.01;
        };
        
        group.add(addOutline(orb, 0.03));
    }
    
    return group;
}

// Zone 3: Experience (buildings)
function createExperienceZone() {
    const group = new THREE.Group();
    
    for (let i = 0; i < 20; i++) {
        const height = 4 + Math.random() * 8;
        const width = 1.5 + Math.random() * 2;
        
        const buildingGeometry = new THREE.BoxGeometry(width, height, width);
        const buildingMaterial = createAnimeMaterial(0x7f8c8d);
        const building = new THREE.Mesh(buildingGeometry, buildingMaterial);
        
        const z = -65 - (i * 2.5);
        const pathX = getPathX(z);
        const side = i % 2 === 0 ? 1 : -1;
        const distance = 8 + Math.random() * 7;
        
        building.position.set(pathX + side * distance, height / 2 - 1.5, z);
        building.scale.set(1.5, 1.5, 1.5);
        
        group.add(addOutline(building, 0.03));
    }
    
    return group;
}

// Zone 4: Projects (holographic floor and pillars)
function createProjectsZone() {
    const group = new THREE.Group();
    
    // Holographic floor
    const floorGeometry = new THREE.PlaneGeometry(30, 60, 20, 40);
    const floorMaterial = new THREE.MeshBasicMaterial({
        color: 0x00d4ff,
        transparent: true,
        opacity: 0.3,
        wireframe: true
    });
    const floor = new THREE.Mesh(floorGeometry, floorMaterial);
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(getPathX(-145), -1.3, -145);
    group.add(floor);
    
    // 6 tech pillars
    for (let i = 0; i < 6; i++) {
        const pillarGeometry = new THREE.CylinderGeometry(0.5, 0.5, 6, 6);
        const pillarMaterial = createAnimeMaterial(0x00d4ff);
        const pillar = new THREE.Mesh(pillarGeometry, pillarMaterial);
        
        const angle = (i / 6) * Math.PI * 2;
        const radius = 10;
        const z = -145;
        const pathX = getPathX(z);
        
        pillar.position.set(pathX + Math.cos(angle) * radius, 2, z + Math.sin(angle) * radius);
        
        pillar.userData.animate = (time) => {
            pillar.rotation.y = time;
        };
        
        group.add(addOutline(pillar, 0.03));
    }
    
    return group;
}

// Zone 5: Skills (wireframe core with orbiting orbs)
function createSkillsZone() {
    const group = new THREE.Group();
    
    // Magenta wireframe core
    const coreGeometry = new THREE.IcosahedronGeometry(3, 1);
    const coreMaterial = new THREE.MeshBasicMaterial({
        color: 0xe91e63,
        wireframe: true
    });
    const core = new THREE.Mesh(coreGeometry, coreMaterial);
    core.position.set(getPathX(-200), 3, -200);
    
    core.userData.animate = (time) => {
        core.rotation.x = time * 0.3;
        core.rotation.y = time * 0.5;
    };
    
    group.add(core);
    
    // 10 orbiting orbs
    for (let i = 0; i < 10; i++) {
        const orbGeometry = new THREE.SphereGeometry(0.4, 16, 16);
        const orbMaterial = createAnimeMaterial(0xff7675);
        const orb = new THREE.Mesh(orbGeometry, orbMaterial);
        
        const angle = (i / 10) * Math.PI * 2;
        const radius = 6;
        orb.position.set(
            getPathX(-200) + Math.cos(angle) * radius,
            3,
            -200 + Math.sin(angle) * radius
        );
        
        orb.userData.animate = (time) => {
            const newAngle = angle + time;
            const pathX = getPathX(-200);
            orb.position.x = pathX + Math.cos(newAngle) * radius;
            orb.position.z = -200 + Math.sin(newAngle) * radius;
            orb.position.y = 3 + Math.sin(time * 2 + i) * 0.5;
        };
        
        group.add(addOutline(orb, 0.03));
    }
    
    return group;
}

// Zone 6: Education (monument with columns)
function createEducationZone() {
    const group = new THREE.Group();
    
    // Gold monument
    const monumentGeometry = new THREE.BoxGeometry(6, 4, 6);
    const monumentMaterial = createAnimeMaterial(0xf39c12);
    const monument = new THREE.Mesh(monumentGeometry, monumentMaterial);
    monument.position.set(getPathX(-245), 1, -245);
    group.add(addOutline(monument, 0.03));
    
    // 4 columns
    for (let i = 0; i < 4; i++) {
        const columnGeometry = new THREE.CylinderGeometry(0.5, 0.6, 5, 8);
        const columnMaterial = createAnimeMaterial(0xecf0f1);
        const column = new THREE.Mesh(columnGeometry, columnMaterial);
        
        const angle = (i / 4) * Math.PI * 2 + Math.PI / 4;
        const radius = 5;
        const pathX = getPathX(-245);
        
        column.position.set(
            pathX + Math.cos(angle) * radius,
            1.5,
            -245 + Math.sin(angle) * radius
        );
        
        group.add(addOutline(column, 0.03));
    }
    
    return group;
}

// Zone 7: Contact (portal with particles)
function createContactZone() {
    const group = new THREE.Group();
    
    // Blue portal
    const portalGeometry = new THREE.TorusGeometry(4, 0.5, 16, 100);
    const portalMaterial = createAnimeMaterial(0x3498db);
    const portal = new THREE.Mesh(portalGeometry, portalMaterial);
    portal.position.set(getPathX(-282), 3, -282);
    
    portal.userData.animate = (time) => {
        portal.rotation.y = time;
        portal.position.y = 3 + Math.sin(time * 2) * 0.3;
    };
    
    group.add(addOutline(portal, 0.03));
    
    // Portal particles
    const particleCount = 100;
    const particleGeometry = new THREE.BufferGeometry();
    const positions = new Float32Array(particleCount * 3);
    
    for (let i = 0; i < particleCount; i++) {
        const angle = Math.random() * Math.PI * 2;
        const radius = Math.random() * 4;
        positions[i * 3] = Math.cos(angle) * radius;
        positions[i * 3 + 1] = (Math.random() - 0.5) * 8;
        positions[i * 3 + 2] = Math.sin(angle) * radius;
    }
    
    particleGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const particleMaterial = new THREE.PointsMaterial({
        color: 0x00d4ff,
        size: 0.2
    });
    const particles = new THREE.Points(particleGeometry, particleMaterial);
    particles.position.set(getPathX(-282), 3, -282);
    
    particles.userData.animate = (time) => {
        particles.rotation.y = -time * 0.5;
    };
    
    group.add(particles);
    
    return group;
}

// Create particles
function createParticles() {
    const group = new THREE.Group();
    
    // 1000 dust particles
    const dustGeometry = new THREE.BufferGeometry();
    const dustPositions = new Float32Array(1000 * 3);
    for (let i = 0; i < 1000; i++) {
        dustPositions[i * 3] = (Math.random() - 0.5) * 100;
        dustPositions[i * 3 + 1] = Math.random() * 20;
        dustPositions[i * 3 + 2] = (Math.random() - 0.5) * 300;
    }
    dustGeometry.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3));
    const dustMaterial = new THREE.PointsMaterial({ color: 0xffffff, size: 0.1, opacity: 0.6, transparent: true });
    const dust = new THREE.Points(dustGeometry, dustMaterial);
    group.add(dust);
    
    // 600 cyan falling streamers
    const streamerGeometry = new THREE.BufferGeometry();
    const streamerPositions = new Float32Array(600 * 3);
    for (let i = 0; i < 600; i++) {
        streamerPositions[i * 3] = (Math.random() - 0.5) * 80;
        streamerPositions[i * 3 + 1] = Math.random() * 30;
        streamerPositions[i * 3 + 2] = (Math.random() - 0.5) * 300;
    }
    streamerGeometry.setAttribute('position', new THREE.BufferAttribute(streamerPositions, 3));
    const streamerMaterial = new THREE.PointsMaterial({ color: 0x00d4ff, size: 0.3, opacity: 0.8, transparent: true });
    const streamers = new THREE.Points(streamerGeometry, streamerMaterial);
    streamers.userData.animate = (time) => {
        const positions = streamers.geometry.attributes.position.array;
        for (let i = 0; i < 600; i++) {
            positions[i * 3 + 1] -= 0.05;
            if (positions[i * 3 + 1] < 0) positions[i * 3 + 1] = 30;
        }
        streamers.geometry.attributes.position.needsUpdate = true;
    };
    group.add(streamers);
    
    // 2000 stars
    const starGeometry = new THREE.BufferGeometry();
    const starPositions = new Float32Array(2000 * 3);
    for (let i = 0; i < 2000; i++) {
        starPositions[i * 3] = (Math.random() - 0.5) * 200;
        starPositions[i * 3 + 1] = Math.random() * 50 + 10;
        starPositions[i * 3 + 2] = (Math.random() - 0.5) * 300;
    }
    starGeometry.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    const starMaterial = new THREE.PointsMaterial({ color: 0xffffff, size: 0.15, opacity: 0.9, transparent: true });
    const stars = new THREE.Points(starGeometry, starMaterial);
    group.add(stars);
    
    return group;
}

// Initialize scene
function init() {
    // Scene
    scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x1a1a2e, 0.008);
    
    // Camera
    camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 1000);
    camera.position.set(0, 6, 15);
    
    // Renderer
    const canvas = document.getElementById('canvas3d');
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    
    // Lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.7);
    scene.add(ambientLight);
    
    const directionalLight = new THREE.DirectionalLight(0xffffff, 0.5);
    directionalLight.position.set(5, 10, 5);
    scene.add(directionalLight);
    
    // Post-processing
    composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));
    
    const bloomPass = new UnrealBloomPass(
        new THREE.Vector2(window.innerWidth, window.innerHeight),
        1.2, 0.2, 0.5
    );
    composer.addPass(bloomPass);
    
    // Create world
    ground = createGround();
    scene.add(ground);
    
    character = createCharacter();
    character.position.y = 50;
    scene.add(character);
    
    // Add zones
    scene.add(createIntroZone());
    scene.add(createAboutZone());
    scene.add(createExperienceZone());
    scene.add(createProjectsZone());
    scene.add(createSkillsZone());
    scene.add(createEducationZone());
    scene.add(createContactZone());
    scene.add(createParticles());
    
    // Event listeners
    window.addEventListener('resize', onWindowResize);
    window.addEventListener('wheel', onWheel);
    window.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mouseup', onMouseUp);
    window.addEventListener('mousemove', onMouseMove);
    
    document.getElementById('start-journey').addEventListener('click', startJourney);
}

// Load config and generate content panels
async function loadConfig() {
    const response = await fetch('config.json');
    config = await response.json();
    generateContentPanels();
}

// Generate content panels from config
function generateContentPanels() {
    const container = document.getElementById('content-panels');
    
    // Zone 0: Introduction
    const introPanel = createPanel(0, `
        <h2>👋 ${config.personal.name}</h2>
        <p style="font-size: 1.1rem; color: #00d4ff;">${config.personal.title}</p>
        ${config.personal.bio.map(text => `<p>${text}</p>`).join('')}
        <div style="margin-top: 20px;">
            ${config.personal.stats.map(stat => `
                <div class="stat-item">
                    <span class="stat-label">${stat.label}</span>
                    <span class="stat-value">${stat.value}</span>
                </div>
            `).join('')}
        </div>
    `);
    container.appendChild(introPanel);
    
    // Zone 1: About (shown in intro)
    
    // Zone 2: Experience
    const expPanel = createPanel(2, `
        <h2>💼 Professional Experience</h2>
        ${config.experience.map(exp => `
            <div class="experience-item">
                <h3>${exp.title}</h3>
                <div class="company">${exp.company}</div>
                <div class="period">${exp.period}</div>
                <p>${exp.description}</p>
            </div>
        `).join('')}
    `);
    container.appendChild(expPanel);
    
    // Zone 3: Projects
    const projPanel = createPanel(3, `
        <h2>🚀 Featured Projects</h2>
        ${config.projects.map(proj => `
            <div class="project-item" style="background: ${proj.gradient}; background-size: 200%; padding: 20px; border-radius: 15px; margin-bottom: 15px;">
                <h3>${proj.emoji} ${proj.name}</h3>
                <p style="margin-top: 10px;">${proj.description}</p>
                <div class="project-tags">
                    ${proj.tags.map(tag => `<span class="tag">${tag}</span>`).join('')}
                </div>
            </div>
        `).join('')}
    `);
    container.appendChild(projPanel);
    
    // Zone 4: Skills
    const skillPanel = createPanel(4, `
        <h2>⚡ Technical Skills</h2>
        ${config.skills.map(category => `
            <div class="skill-category">
                <h3>${category.category}</h3>
                <div class="skill-items">
                    ${category.items.map(skill => `
                        <div class="skill-item">
                            <span>${skill.name}</span>
                            <div class="skill-bar">
                                <div class="skill-fill" style="width: ${skill.level}%"></div>
                            </div>
                            <span>${skill.level}%</span>
                        </div>
                    `).join('')}
                </div>
            </div>
        `).join('')}
    `);
    container.appendChild(skillPanel);
    
    // Zone 5: Education
    const eduPanel = createPanel(5, `
        <h2>🎓 Education & Certifications</h2>
        ${config.education.map(edu => `
            <div class="education-item">
                <h3>${edu.icon} ${edu.degree}</h3>
                <div class="institution">${edu.institution}</div>
                <div class="period">${edu.period}</div>
                <p>${edu.description}</p>
            </div>
        `).join('')}
        <div style="margin-top: 20px;">
            <h3 style="color: #fdcb6e; margin-bottom: 10px;">Certifications</h3>
            <ul>
                ${config.certifications.map(cert => `<li>✓ ${cert}</li>`).join('')}
            </ul>
        </div>
    `);
    container.appendChild(eduPanel);
    
    // Zone 6: Contact
    const contactPanel = createPanel(6, `
        <h2>📬 ${config.contact.greeting}</h2>
        <p>${config.contact.message}</p>
        <div class="contact-links">
            ${config.contact.links.map(link => `
                <a href="${link.url}" class="contact-link" target="_blank">
                    <span class="contact-icon">${link.icon}</span>
                    <span>${link.text}</span>
                </a>
            `).join('')}
        </div>
    `);
    container.appendChild(contactPanel);
}

function createPanel(zoneIndex, content) {
    const panel = document.createElement('div');
    panel.className = 'content-panel';
    panel.dataset.zone = zoneIndex;
    panel.innerHTML = content;
    return panel;
}

// Start journey animation
function startJourney() {
    document.getElementById('intro-screen').classList.remove('active');
    document.getElementById('scroll-hint').style.display = 'block';
    
    // Animate character descent with spin
    const startTime = Date.now();
    const spinDescent = () => {
        const elapsed = Date.now() - startTime;
        const progress = Math.min(elapsed / 2000, 1);
        
        character.position.y = 50 - (51.5 * progress);
        character.rotation.y = progress * Math.PI * 4;
        
        if (progress < 1) {
            requestAnimationFrame(spinDescent);
        }
    };
    spinDescent();
}

// Event handlers
function onWindowResize() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    composer.setSize(window.innerWidth, window.innerHeight);
}

function onWheel(event) {
    const delta = event.deltaY * 0.05;
    targetZ = Math.max(-300, Math.min(0, targetZ - delta));
    scrollProgress = Math.abs(targetZ) / 300;
    
    updateZone();
    updateProgressBar();
}

function onMouseDown(event) {
    isMouseDown = true;
    mouseX = event.clientX;
    mouseY = event.clientY;
}

function onMouseUp() {
    isMouseDown = false;
}

function onMouseMove(event) {
    if (isMouseDown) {
        const deltaX = event.clientX - mouseX;
        cameraRotation += deltaX * 0.005;
        mouseX = event.clientX;
        mouseY = event.clientY;
    }
}

function updateZone() {
    const newZone = zones.findIndex(zone => targetZ >= zone.end && targetZ <= zone.start);
    
    if (newZone !== -1 && newZone !== currentZone) {
        currentZone = newZone;
        document.querySelector('.zone-name').textContent = zones[newZone].name;
        
        // Update active dot
        document.querySelectorAll('.dot').forEach((dot, index) => {
            dot.classList.toggle('active', index === currentZone);
        });
        
        // Update panels
        document.querySelectorAll('.content-panel').forEach(panel => {
            panel.classList.toggle('active', parseInt(panel.dataset.zone) === currentZone);
        });
    }
}

function updateProgressBar() {
    document.querySelector('.progress-fill').style.height = `${scrollProgress * 100}%`;
}

// Animation loop
function animate() {
    requestAnimationFrame(animate);
    
    const time = Date.now() * 0.001;
    
    // Smooth character movement
    characterZ += (targetZ - characterZ) * 0.05;
    character.position.z = characterZ;
    
    // Character follows path
    const pathX = getPathX(characterZ);
    character.position.x = pathX;
    
    // Character rotation based on path direction
    const lookAhead = 2;
    const nextPathX = getPathX(characterZ - lookAhead);
    const targetRotation = Math.PI + Math.atan2(nextPathX - pathX, -lookAhead);
    character.rotation.y += (targetRotation - character.rotation.y) * 0.1;
    
    // Walking animation
    if (Math.abs(targetZ - characterZ) > 0.1) {
        character.children[0].children.forEach((child, index) => {
            if (index >= 5) { // Legs
                child.rotation.x = Math.sin(time * 8) * 0.3;
            }
        });
    }
    
    // Camera follow with rotation
    const cameraDistance = 15;
    const cameraHeight = 6;
    const cameraOffsetX = Math.sin(cameraRotation) * cameraDistance;
    const cameraOffsetZ = Math.cos(cameraRotation) * cameraDistance;
    
    camera.position.x += (pathX + cameraOffsetX - camera.position.x) * 0.05;
    camera.position.y += (cameraHeight - camera.position.y) * 0.05;
    camera.position.z += (characterZ + cameraOffsetZ - camera.position.z) * 0.05;
    camera.lookAt(pathX, 0, characterZ);
    
    // Animate scene objects
    scene.traverse(object => {
        if (object.userData.animate) {
            object.userData.animate(time);
        }
    });
    
    composer.render();
}

// Start application
async function start() {
    // Show loading
    const loadingScreen = document.getElementById('loading-screen');
    
    await loadConfig();
    init();
    
    // Hide loading, show intro
    setTimeout(() => {
        loadingScreen.style.opacity = '0';
        setTimeout(() => {
            loadingScreen.style.display = 'none';
            document.getElementById('intro-screen').classList.add('active');
        }, 500);
    }, 2000);
    
    animate();
}

start();
