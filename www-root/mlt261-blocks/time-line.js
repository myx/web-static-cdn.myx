// A small line of one measure over time. See docs/blocks.md, "A line over time".

import { el, replaceChildren } from "../mlt261/markup.js";
import { momentDate, valueNode } from "../mlt261/values.js";

const SVG_SPACE = "http://www.w3.org/2000/svg";

export function timeLineNodes({ points: givenPoints, of: momentKind = "day", measure: amountField = {}, label: lineLabel }) {
	const pointList = givenPoints.map(({ moment: pointMoment, value: pointValue }) => ({ pointMoment, pointValue, pointTime: momentKind === "day" ? Date.parse(pointMoment) : momentDate(pointMoment).getTime() })).sort((onePoint, otherPoint) => onePoint.pointTime - otherPoint.pointTime);
	const knownPoints = pointList.filter(({ pointValue }) => pointValue !== null && pointValue !== undefined);
	if (knownPoints.length === 0) {
		return el("line-none");
	}
	const knownValues = knownPoints.map(({ pointValue }) => pointValue), leastValue = Math.min(...knownValues), greatestValue = Math.max(...knownValues), firstTime = pointList[0].pointTime, timeLength = pointList.at(-1).pointTime - firstTime;
	let pathText = "", segmentLength = 0;
	for (const linePoint of [...pointList, { pointValue: null }]) {
		if (linePoint.pointValue === null || linePoint.pointValue === undefined) {
			// a point alone between two gaps is closed, so that it is drawn as a dot
			pathText += segmentLength === 1 ? "Z" : "";
			segmentLength = 0;
			continue;
		}
		linePoint.placeAcross = timeLength > 0 ? Number(((linePoint.pointTime - firstTime) / timeLength * 100).toFixed(3)) : 50;
		linePoint.placeDown = greatestValue > leastValue ? Number(((greatestValue - linePoint.pointValue) / (greatestValue - leastValue) * 100).toFixed(3)) : 50;
		pathText += `${segmentLength === 0 ? "M" : "L"}${linePoint.placeAcross} ${linePoint.placeDown}`;
		segmentLength += 1;
	}
	const pathNode = document.createElementNS(SVG_SPACE, "path"), drawingNode = document.createElementNS(SVG_SPACE, "svg");
	pathNode.setAttribute("d", pathText);
	drawingNode.setAttribute("viewBox", "0 0 100 100");
	drawingNode.setAttribute("preserveAspectRatio", "none");
	drawingNode.setAttribute("aria-hidden", "true");
	drawingNode.append(pathNode);
	const momentOf = ({ pointMoment }) => valueNode(pointMoment, { kind: momentKind }), lastIndex = knownPoints.length - 1;
	const markNode = el("i"), momentNode = el("line-moment"), amountNode = el("line-value"), plotNode = el("line-plot", { tabindex: "0", role: "group", "aria-label": lineLabel }, drawingNode, markNode);
	let shownIndex = -1;
	const showPoint = (pointIndex) => {
		if (pointIndex === shownIndex) {
			return;
		}
		shownIndex = pointIndex;
		const shownPoint = knownPoints[pointIndex];
		replaceChildren(momentNode, momentOf(shownPoint));
		replaceChildren(amountNode, valueNode(shownPoint.pointValue, amountField));
		markNode.style.insetInlineStart = `${shownPoint.placeAcross}%`;
		markNode.style.insetBlockStart = `${shownPoint.placeDown}%`;
	};
	plotNode.addEventListener("pointermove", ({ clientX: pointerPlace }) => {
		const plotBox = plotNode.getBoundingClientRect(), placeAcross = (pointerPlace - plotBox.left) / plotBox.width * 100;
		const nextIndex = knownPoints.findIndex((linePoint) => linePoint.placeAcross >= placeAcross);
		showPoint(nextIndex < 0 ? lastIndex : nextIndex > 0 && placeAcross - knownPoints[nextIndex - 1].placeAcross < knownPoints[nextIndex].placeAcross - placeAcross ? nextIndex - 1 : nextIndex);
	});
	plotNode.addEventListener("pointerleave", () => showPoint(lastIndex));
	plotNode.addEventListener("blur", () => showPoint(lastIndex));
	plotNode.addEventListener("keydown", (keyEvent) => {
		const nextIndex = { ArrowRight: Math.min(lastIndex, shownIndex + 1), ArrowLeft: Math.max(0, shownIndex - 1), Home: 0, End: lastIndex }[keyEvent.key];
		if (nextIndex !== undefined) {
			keyEvent.preventDefault();
			showPoint(nextIndex);
		}
	});
	showPoint(lastIndex);
	return [el("line-head", { role: "status" }, amountNode, momentNode), plotNode, el("line-edges", { "aria-hidden": "true" }, momentOf(pointList[0]), pointList.length > 1 && momentOf(pointList.at(-1))),
		// the picture is to see, and the table is to hear
		el("line-table", null, el("table", { "aria-label": lineLabel }, el("tbody", null, ...pointList.map((linePoint) => el("tr", null, el("th", { scope: "row" }, momentOf(linePoint)), el("td", null, valueNode(linePoint.pointValue, amountField)))))))];
}
