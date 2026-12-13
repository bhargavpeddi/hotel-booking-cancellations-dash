"""Custom Dash component: a D3 heatmap that reports the clicked cell.

The JavaScript lives in d3_heatmap.js (React + D3). Dash serves the files
listed in ``_js_dist`` and looks the component up as
``window.dash_d3_heatmap.D3Heatmap`` in the browser.
"""
from dash.development.base_component import Component, _explicitize_args

__version__ = "0.1.0"

_js_dist = [
    {"relative_package_path": "d3.v7.min.js", "namespace": "dash_d3_heatmap"},
    {"relative_package_path": "d3_heatmap.js", "namespace": "dash_d3_heatmap"},
]


class D3Heatmap(Component):
    """A heatmap drawn with D3.

    Props
    -----
    id : str
    data : list of dicts with keys row, col, value (0-1), n, canceled
    rows : list of row labels (top to bottom)
    cols : list of ordered column labels (left to right)
    maxValue : top of the color scale (defaults to the largest value)
    selected : {"row": ..., "col": ...} or None; set by clicking a cell
    ariaLabel : accessible name of the chart
    """

    _children_props = []
    _base_nodes = ["children"]
    _namespace = "dash_d3_heatmap"
    _type = "D3Heatmap"

    def __init__(self, id=None, data=None, rows=None, cols=None, maxValue=None,
                 selected=None, ariaLabel=None, **kwargs):
        self._prop_names = ["id", "data", "rows", "cols", "maxValue", "selected", "ariaLabel"]
        self._valid_wildcard_attributes = []
        self.available_properties = list(self._prop_names)
        self.available_wildcard_properties = []
        _explicit_args = kwargs.pop("_explicit_args")
        _locals = locals()
        _locals.update(kwargs)
        args = {k: _locals[k] for k in _explicit_args}
        for k in ["id"]:
            if k not in args:
                raise TypeError("Required argument `" + k + "` was not specified.")
        super(D3Heatmap, self).__init__(**args)


setattr(D3Heatmap, "__init__", _explicitize_args(D3Heatmap.__init__))
