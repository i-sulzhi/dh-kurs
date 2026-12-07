/** Entry of the stand-alone page of figure 1.4 (a). */

import { AlignFigure } from '../figures/align.js';
import { facts, images } from '../figures/data/plate-00805.js';

export class App {
  constructor(root) {
    this.figure = new AlignFigure(root, { facts, images });
  }
}
