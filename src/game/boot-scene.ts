import Phaser from "phaser"
import { ATLAS } from "./night-scene.ts"

export class BootScene extends Phaser.Scene {
  constructor() {
    super("boot")
  }

  preload() {
    this.load.atlas(ATLAS, "/assets/sprites.png", "/assets/sprites.json")
  }

  create() {
    this.game.events.emit("assets-ready")
  }
}
