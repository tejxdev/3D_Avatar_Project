let scene = new THREE.Scene();
let camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 1000);
let renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(window.devicePixelRatio ? window.devicePixelRatio : 1);
renderer.setClearColor(0x000000);
document.body.style.margin = '0';
document.body.style.overflow = 'hidden';
document.body.appendChild(renderer.domElement);

// move camera back so the avatar appears smaller
camera.position.z = 6.5;
camera.position.y = 0.2;

// lighting for nicer materials and slight xray feel
const ambient = new THREE.AmbientLight(0x404050, 1.2);
scene.add(ambient);
const directional = new THREE.DirectionalLight(0x88ccff, 1.0);
directional.position.set(5, 10, 7);
scene.add(directional);

// Skeleton setup
const JOINT_COUNT = 33; // MediaPipe Pose has 33 landmarks
const jointGroup = new THREE.Group();
scene.add(jointGroup);

// overall skeleton scale for mapping normalized landmarks to world coords
const SKELETON_SCALE = 2.0; // smaller -> avatar appears smaller in view

// create small sphere for each joint (glowing/translucent blue)
const jointGeometry = new THREE.SphereGeometry(0.05, 12, 10);
const jointMaterial = new THREE.MeshStandardMaterial({ color: 0x66ccff, emissive: 0x113355, transparent: true, opacity: 0.85, roughness: 0.2, metalness: 0.1 });
const joints = [];
for (let i = 0; i < JOINT_COUNT; i++) {
	const m = new THREE.Mesh(jointGeometry, jointMaterial);
	m.visible = false;
	joints.push(m);
	jointGroup.add(m);
}

// head mesh (round helmet-like sphere)
const HEAD_SIZE_MULTIPLIER = 1.0; // multiply estimated facial radius
const MIN_HEAD_RADIUS = 0.04;     // minimum head radius
const headGeometry = new THREE.SphereGeometry(1, 32, 24);
const headMaterial = new THREE.MeshStandardMaterial({ color: 0x66ddff, emissive: 0x224466, transparent: true, opacity: 0.75, roughness: 0.1, metalness: 0.0, side: THREE.DoubleSide });
const headMesh = new THREE.Mesh(headGeometry, headMaterial);
headMesh.visible = false;
scene.add(headMesh);

// common connections roughly matching MediaPipe Pose
const POSE_CONNECTIONS = [
	[0,1],[1,2],[2,3],[3,7],
	[0,4],[4,5],[5,6],[6,8],
	[9,10],
	[11,13],[13,15],[15,17],[15,19],[15,21],
	[12,14],[14,16],[16,18],[16,20],[16,22],
	[11,12],
	[11,23],[12,24],
	[23,24],[23,25],[24,26],
	[25,27],[26,28],
	[27,29],[28,30],[29,31],[30,32]
];

// create cylinder (tube) objects for bones
const bones = [];
const boneGeometry = new THREE.CylinderGeometry(1, 1, 1, 8, 1, true);
const boneMaterial = new THREE.MeshStandardMaterial({ color: 0x33aaff, emissive: 0x112244, transparent: true, opacity: 0.65, side: THREE.DoubleSide });
for (let i = 0; i < POSE_CONNECTIONS.length; i++) {
	const mesh = new THREE.Mesh(boneGeometry.clone(), boneMaterial);
	mesh.visible = false;
	bones.push({ mesh, a: POSE_CONNECTIONS[i][0], b: POSE_CONNECTIONS[i][1] });
	scene.add(mesh);
}

let lastFetch = 0;
async function fetchData() {
	try {
		let res = await fetch('/data');
		let data = await res.json();

		if (data.landmarks && data.landmarks.length > 0) {
			// Create a mapping for quick lookup by index
			const map = {};
			for (const lm of data.landmarks) map[lm.index] = lm;

			// scale and coordinate mapping
			const scale = SKELETON_SCALE; // smaller value makes avatar smaller
			for (let i = 0; i < JOINT_COUNT; i++) {
				const lm = map[i];
				const jm = joints[i];
				if (lm && lm.visibility > 0.2) {
					// convert normalized (0..1) to three.js world coords
					const x = (lm.x - 0.5) * scale;
					const y = -(lm.y - 0.5) * scale;
					const z = -lm.z * scale; // medial z is negative-forward, invert for camera
					jm.position.set(x, y, z);
					jm.visible = true;
				} else {
					jm.visible = false;
				}
			}

			// compute rounded head from facial landmarks (nose, eyes, ears)
			const headIndices = [0,1,2,3,4,5,6,7,8];
			const headPoints = [];
			for (const hi of headIndices) {
				const j = joints[hi];
				if (j && j.visible) headPoints.push(j.position.clone());
			}
			if (headPoints.length > 0) {
				// compute center
				const center = new THREE.Vector3(0,0,0);
				for (const p of headPoints) center.add(p);
				center.multiplyScalar(1 / headPoints.length);
				// compute max distance to center -> approximate radius
				let maxd = 0;
				for (const p of headPoints) maxd = Math.max(maxd, center.distanceTo(p));
				// apply multiplier and minimum radius to control size
				const radius = Math.max(MIN_HEAD_RADIUS, maxd * HEAD_SIZE_MULTIPLIER);
				headMesh.position.copy(center);
				headMesh.scale.set(radius, radius, radius);
				headMesh.visible = true;
			} else {
				headMesh.visible = false;
			}

			// update bones: position, length and orientation of cylinder meshes
			for (const b of bones) {
				const a = joints[b.a];
				const c = joints[b.b];
				const mesh = b.mesh;
				if (a && c && a.visible && c.visible) {
					const pA = a.position;
					const pB = c.position;
					const dir = new THREE.Vector3().subVectors(pB, pA);
					const length = dir.length();
					// midpoint
					const mid = new THREE.Vector3().addVectors(pA, pB).multiplyScalar(0.5);
					mesh.position.copy(mid);
					// scale: cylinder's original height is 1, scale.y = length
					// thinner bones for smaller avatar
					mesh.scale.set(0.04, Math.max(length, 0.001), 0.04);
					// orient cylinder so its Y axis aligns with the dir vector
					mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
					mesh.visible = true;
				} else {
					mesh.visible = false;
				}
			}
		}
	} catch (e) {
		console.error('fetch /data failed', e);
	}
}

function animate() {
	requestAnimationFrame(animate);
	if (Date.now() - lastFetch > 100) { // throttle to 10Hz
		fetchData();
		lastFetch = Date.now();
	}
	renderer.render(scene, camera);
}

animate();