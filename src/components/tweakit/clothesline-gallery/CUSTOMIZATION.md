# Customize Clothesline Gallery

In the Input drawer, Scroll (`wheel`), Keyboard (`keyboard`) and Mouse drag (`mouseDrag`) default to on. Choose any combination. These settings travel with the download. Touch gestures and activation of focused controls remain available.

The first print starts in the centre. Assign up to seven image URLs in reading order using `imageUrls`, pair them with descriptions in `imageAlt`, and set `imageCount` to the number to browse. Replace the supplied files or use your own URLs. Set each crop using the matching entries in `focalX` and `focalY` from 0 to 100. An empty image URL uses that slot’s packaged placeholder.

| Setting | Default | Effect |
| --- | --- | --- |
| `imageCount` | 7 | Browse the first 3–7 prints. |
| `printWidth`, `printHeight` | 192 × 244 px | Set the base paper dimensions independently. Larger prints swing more slowly. As a print appears smaller near the ends of the line, its swing quickens. |
| `cornerRadius` | 0 px | Round the paper corners up to 60 px. |
| `spacing` | 92% | Set the distance between pegs as a percentage of base print width. |
| `lineSag` | 148 px | Set the drop from the sides to the middle. Use 0 for a straight cord. |
| `lineColor` | `#a88863` | Set the colour of the cord. |
| `swing` | 21° | Set how strongly a print responds to scrolling. Use 0 to keep prints steady. |
| `settleTime` | 1.7 s | Adjust how quickly a swinging print settles. |
| `ariaLabel` | Hanging print gallery | Give the gallery a descriptive accessible name. |

The gallery scales to its host and lets the surrounding page continue scrolling when the first or last print is reached.
