import { Group, PerspectiveCamera, Scene } from 'three'
import { CSS3DObject, CSS3DRenderer } from 'three/examples/jsm/renderers/CSS3DRenderer.js'

// Preserve the text, contrast and offline preview of the HTML originals.
// CSS3D needs no GPU canvas, textures, fonts or external model downloads.
if (CSS.supports('transform-style', 'preserve-3d') && CSS.supports('perspective', '1px')) {
  const scene = new Scene()
  const stack = new Group()
  const camera = new PerspectiveCamera()
  const renderer = new CSS3DRenderer()
  const objects = sheets.map(el => new CSS3DObject(el))
  stage.append(renderer.domElement)
  scene.add(stack)
  stack.add(...objects)
  renderLayers = ({selected, pitch, turn, scale, depth, w, h}) => {
    camera.position.z = 1850
    camera.fov = Math.atan(h / (2 * camera.position.z)) * 360 / Math.PI
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    renderer.setSize(w,h)
    stack.position.y = h * .035
    stack.rotation.set(-pitch, -.08, turn, 'XYZ')
    stack.scale.setScalar(scale)
    selected.forEach((n, i) => objects[n].position.set(0,0,depth[i]))
    renderer.render(scene, camera)
    stage.dataset.renderer = 'three-css3d'
  }
  draw()
}
