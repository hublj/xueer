import type { ChangelogEntry } from "./changelog.js";

/**
 * 当前版本线（1.12.x）的更新说明。
 *
 * 只保留当前版本线：旧的版本不再随应用加载，需要时从 Git 历史查看。
 * 进入下一条版本线（例如 1.13 或 2.0）时，另起一份文件，这里只留新线。
 */
export const zhCNEntries: ChangelogEntry[] = [
  {
    version: "1.12.0",
    date: "2026-12-27",
    highlights: [
      "【新功能·Git 新建分支与切换】版本历史面板顶部现在能看到当前分支和本地分支，可以直接新建并切换分支，也能切回已有分支；重名、分支不存在、工作区有冲突或被占用时都会给出明确提示，不会悄悄动你的代码。",
    ],
  },
];