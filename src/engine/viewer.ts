import {
  AmbientLight, BufferAttribute, BufferGeometry, CanvasTexture, Color, ConeGeometry, DirectionalLight, DoubleSide, Group, HemisphereLight,
  InstancedMesh, Matrix4, Mesh, MeshLambertMaterial, MeshStandardMaterial, PerspectiveCamera, PlaneGeometry, Quaternion, RepeatWrapping, Scene,
  SRGBColorSpace, SphereGeometry, Vector3, WebGLRenderer, Texture, Fog,
} from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import type { GenResult } from './pipeline';

type Buf = GenResult['walls'];

function geo(b: Buf): BufferGeometry {
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(b.position, 3));
  g.setAttribute('normal', new BufferAttribute(b.normal, 3));
  g.setAttribute('color', new BufferAttribute(b.color, 3));
  if (b.uv) g.setAttribute('uv', new BufferAttribute(b.uv, 2));
  return g;
}

/** Texture de façade procédurale : un étage (3 m) par carreau, fenêtre + volet. Aucune image externe. */
export function facadeTexture(): CanvasTexture {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d')!;
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, 128, 128);
  g.fillStyle = 'rgba(0,0,0,0.06)'; g.fillRect(0, 118, 128, 10);
  g.fillStyle = '#3d4a5c'; g.fillRect(34, 30, 60, 62);
  const gr = g.createLinearGradient(0, 30, 0, 92); gr.addColorStop(0, '#9fb4c8'); gr.addColorStop(1, '#4b5d72');
  g.fillStyle = gr; g.fillRect(38, 34, 52, 54);
  g.fillStyle = '#e8e4da'; g.fillRect(62, 34, 4, 54); g.fillRect(38, 58, 52, 4);
  g.fillStyle = 'rgba(0,0,0,0.18)'; g.fillRect(30, 92, 68, 4);
  const t = new CanvasTexture(c); t.wrapS = t.wrapT = RepeatWrapping; t.colorSpace = SRGBColorSpace; t.anisotropy = 4;
  return t;
}

export class Viewer {
  renderer: WebGLRenderer; scene = new Scene(); camera: PerspectiveCamera; controls: OrbitControls;
  private group = new Group();
  private facade = facadeTexture();

  constructor(private el: HTMLElement) {
    this.renderer = new WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    el.appendChild(this.renderer.domElement);
    this.camera = new PerspectiveCamera(50, 1, 1, 4000);
    this.scene.background = new Color('#bcd6ea');
    this.scene.fog = new Fog('#bcd6ea', 500, 1800);
    this.scene.add(new HemisphereLight('#ffffff', '#8a8576', 1.0), new AmbientLight('#ffffff', 0.35));
    const sun = new DirectionalLight('#fff3dd', 2.0); sun.position.set(-200, 300, 150); this.scene.add(sun);
    this.scene.add(this.group);
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.maxPolarAngle = Math.PI / 2 - 0.02;
    new ResizeObserver(() => this.resize()).observe(el);
    this.resize();
    const loop = () => { this.controls.update(); this.renderer.render(this.scene, this.camera); requestAnimationFrame(loop); };
    loop();
  }

  resize() {
    const w = this.el.clientWidth || 800, h = this.el.clientHeight || 600;
    this.renderer.setSize(w, h); this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
  }

  show(r: GenResult) {
    this.group.traverse((o) => { const m = o as Mesh; m.geometry?.dispose(); });
    this.group.clear();
    const { terrain: T } = r;
    // terrain
    const tg = new PlaneGeometry(T.sizeX, T.sizeZ, T.gw, T.gh);
    tg.rotateX(-Math.PI / 2);
    const p = tg.attributes.position as BufferAttribute;
    for (let i = 0; i < p.count; i++) p.setY(i, T.heights[i]);
    tg.computeVertexNormals();
    const gtex = new Texture(r.ground); gtex.colorSpace = SRGBColorSpace; gtex.needsUpdate = true; gtex.anisotropy = 8;
    this.group.add(new Mesh(tg, new MeshLambertMaterial({ map: gtex })));
    // bâtiments
    const wm = new MeshStandardMaterial({ map: this.facade, vertexColors: true, roughness: 0.9, metalness: 0 });
    this.group.add(new Mesh(geo(r.walls), wm));
    this.group.add(new Mesh(geo(r.roofs), new MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: DoubleSide })));
    const rm = new MeshLambertMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    this.group.add(new Mesh(geo(r.roads), rm));
    this.group.add(new Mesh(geo(r.water), new MeshLambertMaterial({ vertexColors: true })));
    // arbres (instanciés)
    const n = r.trees.length / 5;
    if (n) {
      const trunk = new InstancedMesh(new ConeGeometry(0.25, 1, 5), new MeshLambertMaterial({ color: '#6b4a2f' }), n);
      const crown = new InstancedMesh(new SphereGeometry(1, 8, 6), new MeshLambertMaterial({ color: '#5f8f4a' }), n);
      const m = new Matrix4(), q = new Quaternion();
      for (let i = 0; i < n; i++) {
        const [x, y, z, h, rad] = r.trees.subarray(i * 5, i * 5 + 5);
        m.compose(new Vector3(x, y + h * 0.2, z), q, new Vector3(1, h * 0.4, 1)); trunk.setMatrixAt(i, m);
        m.compose(new Vector3(x, y + h * 0.6, z), q, new Vector3(rad, h * 0.4, rad)); crown.setMatrixAt(i, m);
      }
      this.group.add(trunk, crown);
    }
    const d = Math.max(T.sizeX, T.sizeZ);
    this.camera.position.set(d * 0.55, d * 0.5, d * 0.65);
    this.controls.target.set(0, 5, 0); this.controls.update();
  }
}
