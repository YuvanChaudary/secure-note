"""Isolation Forest model service for login anomaly detection."""

from __future__ import annotations

import math
import random
from dataclasses import dataclass
from typing import Dict, List, Optional, Sequence, Tuple


@dataclass
class _Node:
    feature_index: Optional[int] = None
    split_value: Optional[float] = None
    left: Optional["_Node"] = None
    right: Optional["_Node"] = None
    size: int = 0
    is_leaf: bool = False


class _SimpleIsolationForest:
    """A lightweight Isolation Forest implementation without external dependencies."""

    def __init__(self, n_trees: int = 50, sample_size: int = 32, random_seed: int = 42):
        self.n_trees = n_trees
        self.sample_size = sample_size
        self.random_seed = random_seed
        self.trees: List[_Node] = []
        self._rng = random.Random(random_seed)

    def fit(self, data: Sequence[Sequence[float]]) -> None:
        if not data:
            raise ValueError("training data cannot be empty")

        self.trees = []
        max_depth = math.ceil(math.log2(self.sample_size))

        for _ in range(self.n_trees):
            sample = self._sample_rows(data, self.sample_size)
            tree = self._build_tree(sample, depth=0, max_depth=max_depth)
            self.trees.append(tree)

    def score(self, point: Sequence[float]) -> float:
        if not self.trees:
            raise RuntimeError("model is not trained")

        path_lengths = [self._path_length(point, tree, 0) for tree in self.trees]
        avg_path_length = sum(path_lengths) / len(path_lengths)

        c_n = _c_factor(self.sample_size)
        if c_n <= 0:
            return 0.0

        # Standard Isolation Forest anomaly score in [0, 1].
        return 2.0 ** (-avg_path_length / c_n)

    def _sample_rows(
        self, data: Sequence[Sequence[float]], count: int
    ) -> List[Sequence[float]]:
        if len(data) <= count:
            return list(data)
        return [data[self._rng.randrange(0, len(data))] for _ in range(count)]

    def _build_tree(
        self, rows: Sequence[Sequence[float]], depth: int, max_depth: int
    ) -> _Node:
        if not rows:
            return _Node(size=0, is_leaf=True)

        if depth >= max_depth or len(rows) <= 1 or _all_same(rows):
            return _Node(size=len(rows), is_leaf=True)

        n_features = len(rows[0])
        feature_index = self._rng.randrange(0, n_features)

        values = [r[feature_index] for r in rows]
        min_v = min(values)
        max_v = max(values)

        if min_v == max_v:
            return _Node(size=len(rows), is_leaf=True)

        split_value = self._rng.uniform(min_v, max_v)
        left_rows = [r for r in rows if r[feature_index] < split_value]
        right_rows = [r for r in rows if r[feature_index] >= split_value]

        if not left_rows or not right_rows:
            return _Node(size=len(rows), is_leaf=True)

        return _Node(
            feature_index=feature_index,
            split_value=split_value,
            left=self._build_tree(left_rows, depth + 1, max_depth),
            right=self._build_tree(right_rows, depth + 1, max_depth),
            size=len(rows),
            is_leaf=False,
        )

    def _path_length(self, point: Sequence[float], node: _Node, depth: int) -> float:
        if node.is_leaf:
            return depth + _c_factor(node.size)

        assert node.feature_index is not None
        assert node.split_value is not None
        assert node.left is not None
        assert node.right is not None

        if point[node.feature_index] < node.split_value:
            return self._path_length(point, node.left, depth + 1)
        return self._path_length(point, node.right, depth + 1)


def _all_same(rows: Sequence[Sequence[float]]) -> bool:
    first = rows[0]
    for row in rows[1:]:
        if row != first:
            return False
    return True


def _harmonic_number(n: int) -> float:
    if n <= 0:
        return 0.0
    gamma = 0.5772156649
    return math.log(n) + gamma


def _c_factor(n: int) -> float:
    if n <= 1:
        return 0.0
    return 2.0 * _harmonic_number(n - 1) - (2.0 * (n - 1) / n)


def _generate_synthetic_data(sample_count: int, seed: int = 42) -> List[List[float]]:
    rng = random.Random(seed)
    samples: List[List[float]] = []

    for _ in range(sample_count):
        wrong_pw = rng.randint(0, 4)
        forgot_pw = rng.randint(0, 2)
        hour = rng.randint(7, 23)
        samples.append([float(wrong_pw), float(forgot_pw), float(hour)])

    return samples


_MODEL: Optional[_SimpleIsolationForest] = None


def train_model() -> None:
    """Train Isolation Forest on synthetic login feature data (100 samples)."""
    global _MODEL

    data = _generate_synthetic_data(sample_count=100, seed=42)
    model = _SimpleIsolationForest(n_trees=50, sample_size=32, random_seed=42)
    model.fit(data)
    _MODEL = model


def predict(features: Sequence[float]) -> Dict[str, object]:
    """
    Predict anomaly likelihood for login features.

    features must be [wrong_pw, forgot_pw, hour].
    """
    global _MODEL

    if _MODEL is None:
        train_model()

    if len(features) != 3:
        raise ValueError("features must have exactly 3 values: [wrong_pw, forgot_pw, hour]")

    numeric = [float(features[0]), float(features[1]), float(features[2])]
    score = _MODEL.score(numeric)

    # Common operational threshold for Isolation Forest style scoring.
    is_anomaly = score >= 0.60

    return {
        "score": float(score),
        "is_anomaly": bool(is_anomaly),
    }
