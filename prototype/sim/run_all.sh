#!/bin/bash
# 第11步完整测试流程：地图数据 → 规则单元测试 → 批量自动对局 → 界面测试
set -e
cd "$(dirname "$0")"
echo "== 1 地图数据 =="; python3 mapgraph.py | tail -2
echo "== 2 规则单元测试 =="; python3 -m unittest test_engine 2>&1 | tail -3
echo "== 3 批量自动对局 =="; python3 run.py ${1:-100} | tail -25
python3 export_combats.py
echo "== 4 界面测试 =="
cd ../digital
python3 -m http.server 8765 >/dev/null 2>&1 & SRV=$!; sleep 1
NODE_PATH=$(npm root -g) node tests/ui_test.js || true
kill $SRV
