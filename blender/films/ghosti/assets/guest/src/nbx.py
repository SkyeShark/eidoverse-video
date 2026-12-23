"""numba where there is one (system Python); a stand-in inside Blender, where only the plain functions are used"""
try:
    import numba as nb
except ImportError:
    class nb:
        @staticmethod
        def njit(*a, **k): return (lambda f: f) if not a or not callable(a[0]) else a[0]
        prange = range
