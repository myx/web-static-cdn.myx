// The motion that a style gives a node by a class. Nothing here says how long it takes, or that there is any.

/** Puts `moveName` on a node in the page, and takes it off once its motion is over. Then calls `afterMove`. With no motion, as where the system asks for less, it is done at once. */
export function moveNode(movingNode, moveName, afterMove = () => {}) {
	movingNode.classList.add(moveName);
	// a picture that turns without end is waited for by nobody
	const nodeAnimations = movingNode.getAnimations({ subtree: true }).filter((nodeAnimation) => nodeAnimation.effect.getComputedTiming().endTime !== Infinity);
	const endMove = () => {
		movingNode.classList.remove(moveName);
		afterMove();
	};
	if (nodeAnimations.length === 0) {
		endMove();
	} else {
		Promise.allSettled(nodeAnimations.map((nodeAnimation) => nodeAnimation.finished)).then(endMove);
	}
}
