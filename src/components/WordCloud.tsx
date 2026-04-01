import React, { useEffect, useRef, useState } from 'react';
import * as d3 from 'd3';
import cloud from 'd3-cloud';
import { WordFrequency } from '../types';

interface WordCloudProps {
  words: WordFrequency[];
  width?: number;
  height?: number;
  onWordClick?: (word: string) => void;
}

export function WordCloud({ words, width = 500, height = 400, onWordClick }: WordCloudProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const [tooltip, setTooltip] = useState<{ show: boolean; x: number; y: number; text: string; value: number; type: string } | null>(null);

  useEffect(() => {
    if (!svgRef.current || words.length === 0) return;

    const svg = d3.select(svgRef.current);
    svg.selectAll("*").remove();

    const layout = cloud()
      .size([width, height])
      .words(words.map(d => ({ text: d.text, size: 10 + Math.sqrt(d.value) * 10, type: d.type, value: d.value })))
      .padding(5)
      .rotate(() => (~~(Math.random() * 2) * 90))
      .font("Inter")
      .fontSize(d => d.size!)
      .on("end", draw);

    layout.start();

    function draw(computedWords: any[]) {
      svg
        .attr("width", layout.size()[0])
        .attr("height", layout.size()[1])
        .append("g")
        .attr("transform", `translate(${layout.size()[0] / 2},${layout.size()[1] / 2})`)
        .selectAll("text")
        .data(computedWords)
        .enter().append("text")
        .style("font-size", d => `${d.size}px`)
        .style("font-family", "Inter")
        .style("fill", d => d.type === 'complaint' ? '#ef4444' : '#22c55e')
        .style("transition", "all 0.2s ease")
        .attr("text-anchor", "middle")
        .attr("transform", d => `translate(${[d.x, d.y]})rotate(${d.rotate})`)
        .text(d => d.text)
        .on("mouseover", function(event, d) {
          d3.select(this)
            .style("cursor", "pointer")
            .style("opacity", 0.7)
            .style("text-shadow", "0px 0px 8px rgba(0,0,0,0.2)");
          setTooltip({ show: true, x: event.clientX, y: event.clientY, text: d.text, value: d.value, type: d.type });
        })
        .on("mousemove", function(event, d) {
          setTooltip({ show: true, x: event.clientX, y: event.clientY, text: d.text, value: d.value, type: d.type });
        })
        .on("mouseout", function() {
          d3.select(this)
            .style("opacity", 1)
            .style("text-shadow", "none");
          setTooltip(null);
        })
        .on("click", (event, d) => {
          if (onWordClick) onWordClick(d.text);
        });
    }
  }, [words, width, height, onWordClick]);

  return (
    <div className="relative w-full h-full">
      <svg ref={svgRef} className="w-full h-full" viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="xMidYMid meet" />
      {tooltip && tooltip.show && (
        <div 
          className="fixed z-50 pointer-events-none bg-popover text-popover-foreground px-3 py-2 rounded-md shadow-md border text-sm"
          style={{ left: tooltip.x + 10, top: tooltip.y + 10 }}
        >
          <p className="font-semibold">{tooltip.text}</p>
          <p className="text-xs text-muted-foreground mt-1">
            Type: <span className={tooltip.type === 'complaint' ? 'text-red-500 font-medium capitalize' : 'text-green-500 font-medium capitalize'}>{tooltip.type}</span>
          </p>
          <p className="text-xs text-muted-foreground">Frequency: {tooltip.value}</p>
        </div>
      )}
    </div>
  );
}
