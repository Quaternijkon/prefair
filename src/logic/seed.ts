import { createProject } from "../db/repositories/projectRepository";
import { createItem } from "../db/repositories/itemRepository";
import type { Project } from "../types/project";

const demoTextItems = [
  "深度优先搜索 (DFS) - 沿着树的深度遍历节点，尽可能深地搜索树的分支",
  "广度优先搜索 (BFS) - 从根节点开始，沿着树的宽度遍历节点",
  "A* 搜索算法 - 结合了BFS和启发式搜索，用于路径规划和图遍历",
  "动态规划 - 将复杂问题分解为更简单的子问题，存储子问题结果避免重复计算",
  "贪心算法 - 在每个步骤中都采取当前最优选择，希望导致全局最优解",
  "分治算法 - 将问题分成若干个小问题分别解决，再将结果合并得到最终解",
  "回溯算法 - 通过尝试所有可能的解决方案，遇到失败则回退继续尝试其他路径",
  "快速排序 - 通过一趟排序将数据分割成独立的两部分，递归地排序",
  "归并排序 - 采用分治法，将已有序的子序列合并得到完全有序的序列",
  "哈希表 - 根据关键码值直接访问数据的数据结构，查找时间复杂度O(1)",
  "红黑树 - 一种自平衡二叉查找树，确保最坏情况下基本动态集合操作的时间复杂度为O(log n)",
  "B+树 - 常用于数据库和文件系统的索引结构，所有值都存在叶子节点",
  "布隆过滤器 - 一种空间效率极高的概率数据结构，用于判断元素是否存在于集合中",
  "一致性哈希 - 解决分布式缓存系统中节点增减时的数据重新分布问题",
  "跳表 - 一种基于概率的平衡数据结构，替代平衡树实现快速查找",
];

export async function seedDemoProject(): Promise<Project> {
  const project = await createProject({
    name: "算法知识库对比",
    description: "一个包含经典算法描述的示例项目，用于演示 Pairwise Studio 的成对比较功能",
    itemType: "text",
  });

  for (const text of demoTextItems) {
    await createItem({
      projectId: project.id,
      type: "text",
      name: text.split(" - ")[0],
      content: text,
    });
  }

  return project;
}
