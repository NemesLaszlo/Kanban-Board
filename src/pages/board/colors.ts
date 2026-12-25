import { LABEL_COLORS, type Board, type LabelColor } from '../../domain/model.ts'

/** The color that the fewest labels have. */
export function nextColor(board: Board): LabelColor {
  const used = (color: LabelColor) => Object.values(board.labels).filter((label) => label.color === color).length
  return LABEL_COLORS.reduce((best, color) => (used(color) < used(best) ? color : best))
}
