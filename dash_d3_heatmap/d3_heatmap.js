/*
 * D3Heatmap: a custom Dash component written in React + D3.
 *
 * Draws a matrix of cells (rows x ordered columns) colored by a value with a
 * sequential colormap, labels each cell with its value, shows a tooltip on
 * hover, and reports a clicked cell back to Dash through `setProps({selected})`.
 * Clicking the selected cell again clears the selection.
 *
 * Dash looks components up as window[namespace][type], so the component is
 * registered on window.dash_d3_heatmap.D3Heatmap.
 */
(function () {
  'use strict';
  var React = window.React;
  var d3 = window.d3;

  function fmtPct(v) {
    return (v * 100).toFixed(1) + '%';
  }

  function draw(container, tooltip, props, width) {
    var data = props.data || [];
    var rows = props.rows || [];
    var cols = props.cols || [];
    var selected = props.selected || null;
    var setProps = props.setProps;
    var maxValue = props.maxValue || d3.max(data, function (d) { return d.value; }) || 1;

    var margin = { top: 34, right: 16, bottom: 46, left: 104 };
    var cellH = 42;
    var height = margin.top + rows.length * cellH + margin.bottom;
    var innerW = Math.max(120, width - margin.left - margin.right);
    var innerH = rows.length * cellH;

    var x = d3.scaleBand().domain(cols).range([0, innerW]).padding(0.04);
    var y = d3.scaleBand().domain(rows).range([0, innerH]).padding(0.08);
    var color = d3.scaleSequential(d3.interpolateBlues).domain([0, maxValue]);

    var root = d3.select(container);
    root.selectAll('svg').remove();
    var svg = root.append('svg')
      .attr('width', width)
      .attr('height', height)
      .attr('role', 'img')
      .attr('aria-label', props.ariaLabel || 'Heatmap');

    var g = svg.append('g').attr('transform', 'translate(' + margin.left + ',' + margin.top + ')');

    // Column header (ordered key) and row labels (categorical key)
    g.append('g').selectAll('text').data(cols).join('text')
      .attr('x', function (c) { return x(c) + x.bandwidth() / 2; })
      .attr('y', -10)
      .attr('text-anchor', 'middle')
      .attr('class', 'hm-axis')
      .text(function (c) { return c; });

    g.append('g').selectAll('text').data(rows).join('text')
      .attr('x', -10)
      .attr('y', function (r) { return y(r) + y.bandwidth() / 2; })
      .attr('text-anchor', 'end')
      .attr('dominant-baseline', 'middle')
      .attr('class', 'hm-axis')
      .text(function (r) { return r; });

    var isSel = function (d) {
      return selected && selected.row === d.row && selected.col === d.col;
    };

    var cells = g.append('g').selectAll('g').data(data, function (d) { return d.row + '|' + d.col; })
      .join('g')
      .attr('class', 'hm-cell')
      .attr('transform', function (d) { return 'translate(' + x(d.col) + ',' + y(d.row) + ')'; })
      .style('cursor', 'pointer')
      .style('opacity', function (d) { return selected && !isSel(d) ? 0.45 : 1; });

    cells.append('rect')
      .attr('width', x.bandwidth())
      .attr('height', y.bandwidth())
      .attr('rx', 3)
      .attr('fill', function (d) { return color(d.value); })
      .attr('stroke', function (d) { return isSel(d) ? '#111' : 'none'; })
      .attr('stroke-width', 2.5);

    cells.append('text')
      .attr('x', x.bandwidth() / 2)
      .attr('y', y.bandwidth() / 2)
      .attr('text-anchor', 'middle')
      .attr('dominant-baseline', 'middle')
      .attr('class', 'hm-value')
      .attr('fill', function (d) { return d3.lab(color(d.value)).l < 60 ? '#fff' : '#1b1b1b'; })
      .text(function (d) { return fmtPct(d.value); });

    cells
      .on('mousemove', function (event, d) {
        var box = container.getBoundingClientRect();
        tooltip.style.display = 'block';
        tooltip.style.left = (event.clientX - box.left + 12) + 'px';
        tooltip.style.top = (event.clientY - box.top + 12) + 'px';
        tooltip.innerHTML = '<b>' + d.row + '</b>, booked ' + d.col + ' ahead<br>' +
          'Cancellation rate: <b>' + fmtPct(d.value) + '</b><br>' +
          d3.format(',')(d.canceled) + ' of ' + d3.format(',')(d.n) + ' bookings canceled<br>' +
          '<span class="hm-hint">Click to filter the other charts</span>';
      })
      .on('mouseleave', function () { tooltip.style.display = 'none'; })
      .on('click', function (event, d) {
        if (!setProps) { return; }
        setProps({ selected: isSel(d) ? null : { row: d.row, col: d.col } });
      });

    // Color legend (sequential ramp, 0 to max)
    var legendW = Math.min(220, innerW);
    var defs = svg.append('defs');
    var grad = defs.append('linearGradient').attr('id', (props.id || 'hm') + '-grad');
    d3.range(0, 1.01, 0.1).forEach(function (t) {
      grad.append('stop').attr('offset', (t * 100) + '%').attr('stop-color', color(t * maxValue));
    });
    var lg = svg.append('g').attr('transform', 'translate(' + (margin.left + innerW - legendW) + ',' + (margin.top + innerH + 16) + ')');
    lg.append('rect').attr('width', legendW).attr('height', 10).attr('fill', 'url(#' + (props.id || 'hm') + '-grad)');
    lg.append('text').attr('x', 0).attr('y', 24).attr('class', 'hm-axis').text('0%');
    lg.append('text').attr('x', legendW).attr('y', 24).attr('text-anchor', 'end').attr('class', 'hm-axis').text(fmtPct(maxValue));
    lg.append('text').attr('x', legendW / 2).attr('y', 24).attr('text-anchor', 'middle').attr('class', 'hm-axis').text('Cancellation rate');
  }

  function D3Heatmap(props) {
    var ref = React.useRef(null);
    var tipRef = React.useRef(null);
    var _w = React.useState(600);
    var width = _w[0];
    var setWidth = _w[1];

    // Re-measure on resize so the chart fills its card
    React.useEffect(function () {
      var el = ref.current;
      if (!el) { return undefined; }
      var ro = new ResizeObserver(function (entries) {
        var w = Math.floor(entries[0].contentRect.width);
        if (w > 0) { setWidth(w); }
      });
      ro.observe(el);
      return function () { ro.disconnect(); };
    }, []);

    React.useEffect(function () {
      if (ref.current && tipRef.current) {
        draw(ref.current, tipRef.current, props, width);
      }
    }, [props.data, props.rows, props.cols, props.selected, props.maxValue, width]);

    return React.createElement(
      'div',
      { id: props.id, ref: ref, className: 'd3-heatmap', style: { position: 'relative', width: '100%' } },
      React.createElement('div', { ref: tipRef, className: 'hm-tooltip', style: { display: 'none' } })
    );
  }

  window.dash_d3_heatmap = window.dash_d3_heatmap || {};
  window.dash_d3_heatmap.D3Heatmap = D3Heatmap;
})();
