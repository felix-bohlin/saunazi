import "@fontsource/pixelify-sans/400.css"
import "opui-css/css/imports.css"
import Phaser from "phaser"

const app = document.querySelector<HTMLDivElement>("#app")!
app.innerHTML = `<div id="stage"></div>`

export const game = new Phaser.Game({
  backgroundColor: "#1b2740",
  parent: "stage",
  pixelArt: true,
  scale: {
    autoCenter: Phaser.Scale.CENTER_BOTH,
    height: 216,
    mode: Phaser.Scale.FIT,
    width: 384,
  },
  scene: {
    create() {
      this.add.rectangle(192, 108, 120, 40, 0x6fc7a8)
    },
  },
  type: Phaser.AUTO,
})
