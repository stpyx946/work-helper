import { BasePage } from './base-page.mjs';
import { selectors, dismissPopups } from '../selectors.mjs';

export class FeishuBitablePage extends BasePage {
  constructor(page, user = 'default') {
    super(page);
    this.user = user;
  }

  /**
   * 创建多维表格并填充数据
   * @param {string} title - 表格标题
   * @param {Array<{name: string, type?: string}>} fields - 字段定义
   * @param {Array<Object>} rows - 数据行，key 为字段名
   * @returns {{ url: string, title: string }}
   */
  async createBitable(title, fields = [], rows = []) {
    // 1. 导航到云文档首页
    await this.navigateTo('https://my.feishu.cn/drive/home/');
    await this.page.waitForTimeout(3000);

    // 2. 点击"新建"卡片
    const newCard = this.page.locator('text=新建文档开始协作').first();
    await newCard.waitFor({ state: 'visible', timeout: 10000 });
    await newCard.click();
    await this.page.waitForTimeout(1000);

    // 3. 选择"多维表格"（弹出模板选择弹窗）
    const bitableOption = await this.find(selectors.bitable.newBitableOption, { timeout: 5000 });
    await bitableOption.click();
    await this.page.waitForTimeout(2000);

    // 4. 在模板弹窗中选择空白模板（会在新标签页打开）
    const newPagePromise = this.page.context().waitForEvent('page', { timeout: 15000 });
    const blankSelectors = [
      'text=新建空白多维表格',
      'text=空白表格',
      'text=空白',
      'text=从空白创建',
      'text=开始创建',
    ];
    let clicked = false;
    for (const sel of blankSelectors) {
      try {
        const el = this.page.locator(sel).first();
        if (await el.isVisible({ timeout: 1500 })) {
          await el.click();
          clicked = true;
          break;
        }
      } catch { continue; }
    }
    if (!clicked) {
      // Fallback: 点击模板网格中第一个卡片（通常是空白模板）
      const firstCard = this.page.locator('[class*="template-card"], [class*="template-item"], [class*="create-card"]').first();
      await firstCard.click();
    }

    // 5. 切换到新标签页
    const newPage = await newPagePromise;
    await newPage.waitForLoadState('domcontentloaded');
    await newPage.waitForTimeout(5000);
    this.page = newPage;

    // 5. 关闭引导弹窗
    await this._dismissGuides();

    // 6. 设置标题
    await this._setTitle(title);

    // 7. 配置字段
    if (fields.length > 0) {
      await this._setupFields(fields);
    }

    // 8. 填充数据行
    if (rows.length > 0) {
      await this._fillRows(fields, rows);
    }

    // 9. 等待保存
    await this.page.waitForTimeout(3000);

    return { url: this.page.url(), title };
  }

  /**
   * 关闭引导弹窗和浮层
   */
  async _dismissGuides() {
    await dismissPopups(this.page);

    // 反复尝试关闭所有引导弹窗（可能有多层/多页）
    for (let attempt = 0; attempt < 5; attempt++) {
      let closed = false;
      const guideButtons = [
        'button:has-text("知道了")',
        'button:has-text("我知道了")',
        'button:has-text("跳过")',
        'button:has-text("开始使用")',
        'button:has-text("稍后")',
        'button:has-text("关闭")',
        'text=隐藏',
        '[class*="guide"] [class*="close"]',
        '[class*="onboarding"] [class*="close"]',
        '[class*="modal"] [class*="close"]',
        '[class*="dialog"] [class*="close"]',
        '[aria-label="关闭"]',
        '[aria-label="Close"]',
        '[class*="close-btn"]',
        '[class*="close-icon"]',
        '[class*="icon-close"]',
      ];

      for (const selector of guideButtons) {
        try {
          const el = await this.page.$(selector);
          if (el && await el.isVisible()) {
            await el.click();
            await this.page.waitForTimeout(500);
            closed = true;
          }
        } catch {
          // ignore
        }
      }

      // 如果本轮没关闭任何弹窗，尝试按 Escape
      if (!closed) {
        await this.page.keyboard.press('Escape');
        await this.page.waitForTimeout(500);
        break;
      }
      await this.page.waitForTimeout(300);
    }
  }

  /**
   * 设置多维表格标题
   */
  async _setTitle(title) {
    const titleInputSelectors = [
      '.note-title__input-container input',
      '.note-title__input-container textarea',
      '.note-title__input-container [contenteditable="true"]',
      '[class*="note-title"] input',
      '[class*="note-title"] textarea',
      '[class*="note-title"] [contenteditable="true"]',
      '.wiki-suite-title input',
      '.wiki-suite-title textarea',
      '.wiki-suite-title [contenteditable="true"]',
      '[class*="bitable-title"] input',
      '[class*="bitable-title"] textarea',
      '[class*="bitable-title"] [contenteditable="true"]',
      '[class*="doc-title"] input',
      '[class*="doc-title"] textarea',
      '[class*="doc-title"] [contenteditable="true"]',
      '[placeholder*="无标题"]',
    ];

    const tryFillTitle = async (timeout = 1500) => {
      for (const selector of titleInputSelectors) {
        try {
          const input = this.page.locator(selector).first();
          if (await input.isVisible({ timeout })) {
            await input.click({ clickCount: 3 });
            await this.page.waitForTimeout(200);
            await this.page.keyboard.press('Control+A');
            await this.page.keyboard.type(title, { delay: 30 });
            await this.page.keyboard.press('Enter');
            await this.page.waitForTimeout(800);
            return true;
          }
        } catch {
          continue;
        }
      }
      return false;
    };

    if (await tryFillTitle()) {
      return;
    }

    const breadcrumbSelectors = [
      'text=未命名多维表格',
      '.wiki-suite-title',
      '[class*="note-title"]',
    ];

    for (const sel of breadcrumbSelectors) {
      try {
        const trigger = this.page.locator(sel).first();
        if (!(await trigger.isVisible({ timeout: 1500 }))) {
          continue;
        }

        await trigger.dblclick();
        await this.page.waitForTimeout(800);
        if (await tryFillTitle(1000)) {
          return;
        }

        await this.page.keyboard.press('F2');
        await this.page.waitForTimeout(500);
        if (await tryFillTitle(1000)) {
          return;
        }
      } catch {
        continue;
      }
    }
  }



  /**
   * 获取表格 Canvas 的位置信息
   */
  async _getCanvasBounds() {
    const canvas = this.page.locator('canvas').first();
    await canvas.waitFor({ state: 'visible', timeout: 10000 });
    const box = await canvas.boundingBox();
    if (!box) throw new Error('无法定位表格画布');
    return box;
  }

  /**
   * 配置字段（重命名第一列 + 添加新列）
   * @param {Array<{name: string, type?: string}>} fields
   */
  async _setupFields(fields) {
    // 第一个字段：双击默认列头名称区域，重命名
    if (fields.length > 0) {
      await this._renameFirstField(fields[0]);
    }

    // 后续字段：点击"+"按钮添加新列
    for (let i = 1; i < fields.length; i++) {
      await this._addField(fields[i], i);
    }
  }

  /**
   * 重命名第一列字段（Canvas 坐标方式）
   */
  async _renameFirstField(field) {
    await this._closeAIOverlays();
    await this.page.waitForTimeout(1000);

    // Canvas 双击列头打开字段编辑弹窗
    const box = await this._getCanvasBounds();
    const headerX = box.x + 150;
    const headerY = box.y + 15;
    await this.page.mouse.dblclick(headerX, headerY);
    await this.page.waitForTimeout(1500);

    // 关闭可能出现的引导浮层（如"字段捷径上线啦"）
    await this._dismissFieldGuide();

    // 在弹窗中输入字段名
    await this._inputFieldName(field.name);

    // 设置字段类型（如果非默认 text）
    if (field.type && field.type !== 'text') {
      await this._setFieldType(field.type);
    }

    // 点击"确定"按钮确认弹窗
    await this._confirmFieldDialog();
  }

  /**
   * 添加新字段列（Canvas 坐标方式点击"+"）
   */
  async _addField(field, existingFieldCount = 1) {
    // 点击"+"按钮添加新列
    let dialogOpened = false;
    try {
      const addBtn = await this.find(selectors.bitable.addFieldButton, { timeout: 2000 });
      await addBtn.click();
      dialogOpened = true;
    } catch {
      // Fallback 1: 右键列头，从上下文菜单插入字段
      const box = await this._getCanvasBounds();
      await this.page.mouse.click(box.x + 150, box.y + 15, { button: 'right' });
      await this.page.waitForTimeout(800);
      const insertOptions = [
        'text=在右侧插入字段',
        'text=插入字段',
        'text=在右方插入',
      ];
      for (const sel of insertOptions) {
        try {
          const el = this.page.locator(sel).first();
          if (await el.isVisible({ timeout: 1000 })) {
            await el.click();
            dialogOpened = true;
            break;
          }
        } catch { continue; }
      }
      if (!dialogOpened) {
        // 关闭右键菜单
        await this.page.keyboard.press('Escape');
        await this.page.waitForTimeout(300);
        // Fallback 2: Canvas 上 "+" 号位置估算
        // 行号区(~70px) + 已有列数 * 默认列宽(~270px) + 偏移
        const plusX = box.x + 70 + existingFieldCount * 270 + 10;
        await this.page.mouse.click(Math.min(plusX, box.x + box.width - 20), box.y + 15);
      }
    }
    await this.page.waitForTimeout(1000);

    // 检查字段编辑弹窗是否打开
    let dialogVisible = false;
    try {
      const confirmBtn = this.page.locator('button:has-text("确定")').first();
      dialogVisible = await confirmBtn.isVisible({ timeout: 1500 });
    } catch {}

    if (!dialogVisible) {
      // 弹窗未打开，双击新创建的列头来打开编辑弹窗
      const box2 = await this._getCanvasBounds();
      const newColCenterX = box2.x + 70 + existingFieldCount * 270 + 135;
      await this.page.mouse.dblclick(
        Math.min(newColCenterX, box2.x + box2.width - 50),
        box2.y + 15,
      );
      await this.page.waitForTimeout(1500);
    }

    // 关闭引导浮层
    await this._dismissFieldGuide();

    // 输入字段名
    await this._inputFieldName(field.name);

    // 设置字段类型
    if (field.type && field.type !== 'text') {
      await this._setFieldType(field.type);
    }

    // 确认弹窗
    await this._confirmFieldDialog();
  }

  /**
   * 在字段编辑面板中输入字段名
   */
  async _inputFieldName(name) {
    // 字段编辑弹窗中的标题输入框
    const inputSelectors = [
      ...selectors.bitable.fieldNameInput,
      '.ud__input__inner',
    ];

    let input = null;
    for (const sel of inputSelectors) {
      try {
        const el = this.page.locator(sel).first();
        if (await el.isVisible({ timeout: 1500 })) {
          input = el;
          break;
        }
      } catch { continue; }
    }

    if (input) {
      await input.click({ clickCount: 3 });
      await this.page.waitForTimeout(200);
    }
    // 全选并输入新名称
    await this.page.keyboard.press('Control+A');
    await this.page.keyboard.type(name, { delay: 30 });
    await this.page.waitForTimeout(300);
  }

  /**
   * 设置字段类型
   * @param {string} type - 类型名称（数字、单选、日期、人员等）
   */
  async _setFieldType(type) {
    const typeMap = {
      number: '数字',
      select: '单选',
      single_select: '单选',
      multi_select: '多选',
      date: '日期',
      person: '人员',
      checkbox: '复选框',
      url: '超链接',
      phone: '电话号码',
      email: '邮箱',
    };

    const typeName = typeMap[type] || type;

    try {
      // 点击类型选择区域
      const typeSelector = await this.find(selectors.bitable.fieldTypeMenu, { timeout: 3000 });
      await typeSelector.click();
      await this.page.waitForTimeout(500);

      // 选择目标类型
      const typeOption = this.page.locator(`text="${typeName}"`).first();
      await typeOption.waitFor({ state: 'visible', timeout: 3000 });
      await typeOption.click();
      await this.page.waitForTimeout(500);
    } catch {
      // 类型切换失败时跳过，保持默认类型
    }
  }

  /**
   * 填充数据行
   * @param {Array<{name: string}>} fields - 字段定义
   * @param {Array<Object>} rows - 数据行
   */
  async _fillRows(fields, rows) {
    for (let rowIdx = 0; rowIdx < rows.length; rowIdx++) {
      const row = rows[rowIdx];

      // 点击"添加记录"按钮（第一行可能已存在空行）
      if (rowIdx > 0) {
        await this._addRow();
      } else {
        // 点击第一行第一个单元格
        await this._clickFirstCell();
      }

      // 逐列填充数据
      for (let colIdx = 0; colIdx < fields.length; colIdx++) {
        const fieldName = fields[colIdx].name;
        const value = row[fieldName];

        if (value !== undefined && value !== null) {
          await this.page.keyboard.type(String(value), { delay: 20 });
        }

        // Tab 切换到下一列（最后一列不需要）
        if (colIdx < fields.length - 1) {
          await this.page.keyboard.press('Tab');
          await this.page.waitForTimeout(300);
        }
      }

      // 完成当前行
      await this.page.keyboard.press('Escape');
      await this.page.waitForTimeout(300);
    }
  }

  /**
   * 点击第一行第一个单元格
   */
  async _clickFirstCell() {
    const box = await this._getCanvasBounds();
    // 双击进入编辑模式（单击只选中单元格，不进入编辑）
    await this.page.mouse.dblclick(box.x + 150, box.y + 45);
    await this.page.waitForTimeout(500);
  }

  /**
   * 关闭 AI 推广卡片和底部模板推荐等遮挡元素
   */
  async _closeAIOverlays() {
    const overlaySelectors = [
      // "Base AI 全新升级" 侧边卡片关闭按钮
      '[class*="ai-card"] [class*="close"]',
      '[class*="ai-banner"] [class*="close"]',
      '[class*="ai-promote"] [class*="close"]',
      '[class*="upgrade"] [class*="close"]',
      // 底部 AI 建议条
      '[class*="ai-suggest"] [class*="close"]',
      '[class*="ai-bar"] [class*="close"]',
      // 通用关闭按钮
      '[class*="base-ai"] [class*="close"]',
      '[class*="banner"] [class*="close"]',
    ];
    for (const sel of overlaySelectors) {
      try {
        const el = this.page.locator(sel).first();
        if (await el.isVisible({ timeout: 1000 })) {
          await el.click();
          await this.page.waitForTimeout(300);
        }
      } catch { continue; }
    }
    // 点击空白区域确保焦点回到表格
    try {
      const grid = this.page.locator('[class*="grid-view"], [class*="bitable-grid"], .bitable-body').first();
      if (await grid.isVisible({ timeout: 2000 })) {
        await grid.click();
        await this.page.waitForTimeout(300);
      }
    } catch {}
  }

  /**
   * 关闭字段编辑时的引导浮层（如"字段捷径上线啦"）
   */
  async _dismissFieldGuide() {
    try {
      const guideBtn = this.page.locator('button:has-text("知道了")').first();
      if (await guideBtn.isVisible({ timeout: 1500 })) {
        await guideBtn.click();
        await this.page.waitForTimeout(500);
      }
    } catch {}
  }

  /**
   * 点击字段编辑弹窗的"确定"按钮
   */
  async _confirmFieldDialog() {
    try {
      const confirmBtn = this.page.locator('button:has-text("确定")').first();
      if (await confirmBtn.isVisible({ timeout: 2000 })) {
        await confirmBtn.click();
      } else {
        await this.page.keyboard.press('Escape');
      }
    } catch {
      await this.page.keyboard.press('Escape');
    }
    await this.page.waitForTimeout(500);
  }

  /**
   * 添加新记录行
   */
  async _addRow() {
    try {
      const addBtn = await this.find(selectors.bitable.addRowButton, { timeout: 3000 });
      await addBtn.click();
    } catch {
      // Fallback: 用键盘快捷方式
      await this.page.keyboard.press('Escape');
      await this.page.waitForTimeout(200);
      const addText = this.page.locator('text=添加记录').first();
      await addText.click();
    }
    await this.page.waitForTimeout(500);

    // 点击新行第一个单元格
    await this._clickFirstCell();
  }

  // ===== 已有多维表格操作 =====

  /**
   * 打开已有的多维表格
   * @param {string} url - 多维表格 URL
   */
  async openBitable(url) {
    await this.navigateTo(url);
    await this.page.waitForTimeout(3000);
    await this._dismissGuides();
    await this._closeAIOverlays();
  }

  /**
   * 向已打开的多维表格追加数据行
   * @param {Array<{name: string}>} fields - 字段定义（需要与表格列一致）
   * @param {Array<Object>} rows - 数据行
   */
  async addRows(fields, rows) {
    await this._closeAIOverlays();
    for (let i = 0; i < rows.length; i++) {
      await this._addRow();
      const row = rows[i];
      for (let colIdx = 0; colIdx < fields.length; colIdx++) {
        const value = row[fields[colIdx].name];
        if (value !== undefined && value !== null) {
          await this.page.keyboard.type(String(value), { delay: 20 });
        }
        if (colIdx < fields.length - 1) {
          await this.page.keyboard.press('Tab');
          await this.page.waitForTimeout(300);
        }
      }
      await this.page.keyboard.press('Escape');
      await this.page.waitForTimeout(300);
    }
  }

  /**
   * 更新指定单元格内容（通过行列索引定位）
   * @param {number} rowIndex - 行索引（0-based，不含表头）
   * @param {number} colIndex - 列索引（0-based，不含行号列）
   * @param {string} value - 新值
   */
  async updateCell(rowIndex, colIndex, value) {
    await this._closeAIOverlays();
    const box = await this._getCanvasBounds();
    // 行号区约 70px，默认列宽约 270px，默认行高约 40px
    const cellX = box.x + 70 + colIndex * 270 + 135;
    const cellY = box.y + 40 + rowIndex * 40 + 20;
    await this.page.mouse.dblclick(Math.min(cellX, box.x + box.width - 30), Math.min(cellY, box.y + box.height - 20));
    await this.page.waitForTimeout(500);
    await this.page.keyboard.press('Control+A');
    await this.page.keyboard.type(String(value), { delay: 20 });
    await this.page.keyboard.press('Enter');
    await this.page.waitForTimeout(300);
  }
}
