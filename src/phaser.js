/**
 * The parts of Phaser that the game uses, which is what `phaser` means here
 * (see `scripts/engine.ts`). The whole of it is more than twice the size.
 *
 * The types are still those of the whole. Something that is not a function
 * after all, such as `this.add.sprite`, has its file to be added below.
 */
import "phaser/src/cameras/2d/index.js"
import "phaser/src/events/EventEmitter.js"
import "phaser/src/gameobjects/DisplayList.js"
import "phaser/src/gameobjects/GameObjectCreator.js"
import "phaser/src/gameobjects/GameObjectFactory.js"
import "phaser/src/gameobjects/UpdateList.js"
import "phaser/src/gameobjects/container/ContainerFactory.js"
import "phaser/src/gameobjects/graphics/GraphicsFactory.js"
import "phaser/src/gameobjects/image/ImageFactory.js"
import "phaser/src/gameobjects/shape/rectangle/RectangleFactory.js"
import "phaser/src/loader/LoaderPlugin.js"
import "phaser/src/loader/filetypes/AtlasJSONFile.js"
import "phaser/src/loader/filetypes/ImageFile.js"
import "phaser/src/scene/ScenePlugin.js"
import "phaser/src/time/Clock.js"
import "phaser/src/tweens/TweenManager.js"
import CONST from "phaser/src/const.js"
import Game from "phaser/src/core/Game.js"
import Color from "phaser/src/display/color/index.js"
import BlendModes from "phaser/src/renderer/BlendModes.js"
import Scale from "phaser/src/scale/index.js"
import Scene from "phaser/src/scene/Scene.js"

export default {
  AUTO: CONST.AUTO,
  BlendModes,
  Display: { Color },
  Game,
  Scale,
  Scene,
}
