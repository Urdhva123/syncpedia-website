/** Same button toggles off; opposite button switches immediately. */
export function nextVoteValue(current: number, clicked: 1 | -1): -1 | 0 | 1 {
  return current === clicked ? 0 : clicked;
}

/** Change to the public like count (upvote only). */
export function likeCountDelta(from: number, to: number): number {
  const wasLiked = from === 1 ? 1 : 0;
  const isLiked = to === 1 ? 1 : 0;
  return isLiked - wasLiked;
}

/** Change to the public dislike count (downvote only). */
export function dislikeCountDelta(from: number, to: number): number {
  const wasDisliked = from === -1 ? 1 : 0;
  const isDisliked = to === -1 ? 1 : 0;
  return isDisliked - wasDisliked;
}

export function voteDelta(from: number, to: number): number {
  return likeCountDelta(from, to);
}
