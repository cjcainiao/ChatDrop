# 项目常用命令：make <target>
# 本机未安装 make，需先安装：choco install make 或 scoop install make

.PHONY: help install dev start typecheck test check clean

help:
	@echo 可用命令：
	@echo   make install      安装依赖
	@echo   make dev          启动开发服务
	@echo   make start        生产模式启动
	@echo   make typecheck    类型检查
	@echo   make test         跑测试
	@echo   make check        typecheck + test
	@echo   make clean        删除 node_modules 和 logs

install:
	npm install

dev:
	npm run dev

start:
	npm start

typecheck:
	npm run typecheck

test:
	npm test

check: typecheck test

clean:
	node -e "const fs=require('node:fs');for(const p of ['node_modules','logs'])fs.rmSync(p,{recursive:true,force:true});console.log('cleaned')"
