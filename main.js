'use strict';

var obsidian = require('obsidian');

const DEFAULT_SETTINGS = {
    showFilenameInParentheses: false
};

class TitleRecallPlugin extends obsidian.Plugin {

    async onload() {
        console.log('Loading Title Recall');

        await this.loadSettings();

        // Add settings tab
        this.addSettingTab(new TitleRecallSettingTab(this.app, this));

        // Wait for layout to be ready
        this.app.workspace.onLayoutReady(() => {
            this.refresh();
        });

        // Update titles when files change
        this.registerEvent(
            this.app.vault.on('modify', (file) => {
                if (file instanceof obsidian.TFile && file.extension === 'md') {
                    setTimeout(() => this.updateFile(file), 100);
                }
            })
        );

        this.registerEvent(
            this.app.vault.on('create', (file) => {
                if (file instanceof obsidian.TFile && file.extension === 'md') {
                    setTimeout(() => this.updateFile(file), 100);
                }
            })
        );

        this.registerEvent(
            this.app.vault.on('rename', (file) => {
                if (file instanceof obsidian.TFile && file.extension === 'md') {
                    setTimeout(() => this.updateFile(file), 100);
                }
            })
        );

        // Re-update when layout changes
        this.registerEvent(
            this.app.workspace.on('layout-change', () => {
                setTimeout(() => this.refresh(), 100);
            })
        );

        // Update when active leaf changes
        this.registerEvent(
            this.app.workspace.on('active-leaf-change', () => {
                setTimeout(() => this.updateTabs(), 50);
            })
        );
    }

    onunload() {
        console.log('Unloading Title Recall');
    }

    async loadSettings() {
        this.settings = Object.assign({}, DEFAULT_SETTINGS, await this.loadData());
    }

    async saveSettings() {
        await this.saveData(this.settings);
        this.refresh();
    }

    refresh() {
        this.updateExplorer();
        this.updateTabs();
    }

    updateFile(file) {
        this.updateExplorerFile(file);
        this.updateTabFile(file);
    }

    async updateExplorer() {
        const files = this.app.vault.getMarkdownFiles();
        for (const file of files) {
            await this.updateExplorerFile(file);
        }
    }

    async updateTabs() {
        const leaves = this.app.workspace.getLeavesOfType('markdown');
        for (const leaf of leaves) {
            if (leaf.view && leaf.view.file) {
                await this.updateTabFile(leaf.view.file);
            }
        }
    }

    getFileExplorer() {
        const leaves = this.app.workspace.getLeavesOfType('file-explorer');
        if (leaves.length === 0) return null;
        return leaves[0].view;
    }

    async updateExplorerFile(file) {
        const fileExplorer = this.getFileExplorer();
        if (!fileExplorer || !fileExplorer.fileItems) return;

        const fileItem = fileExplorer.fileItems[file.path];
        if (!fileItem) return;

        let titleEl = null;
        if (fileItem.selfEl) {
            titleEl = fileItem.selfEl.querySelector('.nav-file-title-content');
        }
        if (!titleEl && fileItem.titleInnerEl) {
            titleEl = fileItem.titleInnerEl;
        }
        if (!titleEl && fileItem.titleEl) {
            titleEl = fileItem.titleEl;
        }

        if (!titleEl) return;

        try {
            const content = await this.app.vault.cachedRead(file);
            const title = this.getTitle(content, file.basename);
            titleEl.textContent = this.format(title, file.name);
        } catch (e) {
            // ignore
        }
    }

    async updateTabFile(file) {
        const leaves = this.app.workspace.getLeavesOfType('markdown');

        for (const leaf of leaves) {
            if (leaf.view && leaf.view.file && leaf.view.file.path === file.path) {
                try {
                    const content = await this.app.vault.cachedRead(file);
                    const title = this.getTitle(content, file.basename);
                    const finalTitle = this.format(title, file.name);

                    // Update tab header
                    if (leaf.tabHeaderInnerTitleEl) {
                        leaf.tabHeaderInnerTitleEl.textContent = finalTitle;
                    }
                    // Alternative tab header location
                    if (leaf.tabHeaderEl) {
                        const inner = leaf.tabHeaderEl.querySelector('.workspace-tab-header-inner-title');
                        if (inner) {
                            inner.textContent = finalTitle;
                        }
                    }
                } catch (e) {
                    // ignore
                }
            }
        }
    }

    format(title, filename) {
        if (this.settings.showFilenameInParentheses) {
            return title + ' (' + filename + ')';
        }
        return title;
    }

    getTitle(content, fallback) {
        if (!content || content.trim() === '') {
            return fallback;
        }

        let text = content;

        // Remove frontmatter
        if (text.startsWith('---')) {
            const end = text.indexOf('---', 3);
            if (end !== -1) {
                text = text.substring(end + 3).trim();
            }
        }

        // First H1
        const h1 = text.match(/^#\s+(.+)$/m);
        if (h1) {
            return h1[1].trim();
        }

        // Any heading
        const heading = text.match(/^#{1,6}\s+(.+)$/m);
        if (heading) {
            return heading[1].trim();
        }

        // First line of content
        const lines = text.split('\n');
        for (const line of lines) {
            const t = line.trim();
            if (t && !t.startsWith('![') && !t.startsWith('```')) {
                let clean = t
                    .replace(/\*\*(.+?)\*\*/g, '$1')
                    .replace(/\*(.+?)\*/g, '$1')
                    .replace(/_(.+?)_/g, '$1')
                    .replace(/`(.+?)`/g, '$1')
                    .replace(/\[(.+?)\]\(.+?\)/g, '$1');

                if (clean.length > 50) {
                    clean = clean.substring(0, 47) + '...';
                }
                return clean;
            }
        }

        return fallback;
    }
}

class TitleRecallSettingTab extends obsidian.PluginSettingTab {
    constructor(app, plugin) {
        super(app, plugin);
        this.plugin = plugin;
    }

    display() {
        var containerEl = this.containerEl;
        var plugin = this.plugin;

        containerEl.empty();

        containerEl.createEl('h2', { text: 'Title Recall Settings' });

        new obsidian.Setting(containerEl)
            .setName('Show filename in parentheses')
            .setDesc('Display the original filename after the title. Example: "My Note Title (Untitled 1.md)"')
            .addToggle(function(toggle) {
                toggle.setValue(plugin.settings.showFilenameInParentheses);
                toggle.onChange(async function(value) {
                    plugin.settings.showFilenameInParentheses = value;
                    await plugin.saveSettings();
                });
            });
    }
}

module.exports = TitleRecallPlugin;
