class MemoryAllocator {
    constructor() {
        this.memory = [];
        this.totalSize = 100;
        this.processes = new Map();
        this.processCounter = 1;
        this.initializeEventListeners();
    }

    initializeEventListeners() {
        document.getElementById('initMemory').addEventListener('click', () => this.initializeMemory());
        document.getElementById('allocateBtn').addEventListener('click', () => this.allocateProcess());
        document.getElementById('deallocateBtn').addEventListener('click', () => this.deallocateProcess());
        document.getElementById('clearBtn').addEventListener('click', () => this.clearAll());
    }

    initializeMemory() {
        const size = parseInt(document.getElementById('memorySize').value);
        if (size < 10 || size > 500) {
            alert('Memory size must be between 10 and 500 MB');
            return;
        }
        this.totalSize = size;
        this.memory = [{ start: 0, size: size, status: 'free', processId: null }];
        this.processes.clear();
        this.processCounter = 1;
        this.render();
        this.updateStats();
    }

    allocateProcess() {
        if (this.memory.length === 0) {
            alert('Please initialize memory first!');
            return;
        }

        const processSize = parseInt(document.getElementById('processSize').value);
        const processName = document.getElementById('processName').value.trim() || `P${this.processCounter}`;
        const algorithm = document.getElementById('algorithm').value;

        if (processSize < 1) {
            alert('Process size must be at least 1 MB');
            return;
        }

        let allocated = false;
        let blockIndex = -1;

        switch (algorithm) {
            case 'firstFit':
                blockIndex = this.firstFit(processSize);
                break;
            case 'bestFit':
                blockIndex = this.bestFit(processSize);
                break;
            case 'worstFit':
                blockIndex = this.worstFit(processSize);
                break;
        }

        if (blockIndex !== -1) {
            this.splitBlock(blockIndex, processSize, processName);
            allocated = true;
        }

        if (!allocated) {
            alert(`Cannot allocate process ${processName}: Not enough contiguous memory!`);
            return;
        }

        this.processCounter++;
        this.render();
        this.updateStats();
    }

    firstFit(size) {
        for (let i = 0; i < this.memory.length; i++) {
            if (this.memory[i].status === 'free' && this.memory[i].size >= size) {
                return i;
            }
        }
        return -1;
    }

    bestFit(size) {
        let bestIndex = -1;
        let bestSize = Infinity;

        for (let i = 0; i < this.memory.length; i++) {
            if (this.memory[i].status === 'free' && this.memory[i].size >= size) {
                if (this.memory[i].size < bestSize) {
                    bestSize = this.memory[i].size;
                    bestIndex = i;
                }
            }
        }
        return bestIndex;
    }

    worstFit(size) {
        let worstIndex = -1;
        let worstSize = -1;

        for (let i = 0; i < this.memory.length; i++) {
            if (this.memory[i].status === 'free' && this.memory[i].size >= size) {
                if (this.memory[i].size > worstSize) {
                    worstSize = this.memory[i].size;
                    worstIndex = i;
                }
            }
        }
        return worstIndex;
    }

    splitBlock(index, size, processName) {
        const block = this.memory[index];
        const remainingSize = block.size - size;

        if (remainingSize === 0) {
            block.status = 'allocated';
            block.processId = processName;
            this.processes.set(processName, {
                name: processName,
                size: size,
                start: block.start,
                end: block.start + size
            });
        } else {
            block.status = 'allocated';
            block.size = size;
            block.processId = processName;
            this.processes.set(processName, {
                name: processName,
                size: size,
                start: block.start,
                end: block.start + size
            });

            const newBlock = {
                start: block.start + size,
                size: remainingSize,
                status: 'free',
                processId: null
            };
            this.memory.splice(index + 1, 0, newBlock);
        }
    }

    deallocateProcess() {
        const processName = prompt('Enter process name to deallocate:');
        if (!processName) return;

        if (!this.processes.has(processName)) {
            alert(`Process ${processName} not found!`);
            return;
        }

        for (let i = 0; i < this.memory.length; i++) {
            if (this.memory[i].processId === processName) {
                this.memory[i].status = 'free';
                this.memory[i].processId = null;
                this.mergeFreeBlocks();
                this.processes.delete(processName);
                break;
            }
        }

        this.render();
        this.updateStats();
    }

    mergeFreeBlocks() {
        for (let i = 0; i < this.memory.length - 1; i++) {
            if (this.memory[i].status === 'free' && this.memory[i + 1].status === 'free') {
                this.memory[i].size += this.memory[i + 1].size;
                this.memory.splice(i + 1, 1);
                i--;
            }
        }
    }

    clearAll() {
        if (confirm('Are you sure you want to clear all processes?')) {
            this.memory = [{ start: 0, size: this.totalSize, status: 'free', processId: null }];
            this.processes.clear();
            this.processCounter = 1;
            this.render();
            this.updateStats();
        }
    }

    render() {
        const container = document.getElementById('memoryBlocks');
        container.innerHTML = '';

        if (this.memory.length === 0) {
            container.innerHTML = '<div class="empty-message">Initialize memory to begin</div>';
            return;
        }

        this.memory.forEach((block, index) => {
            const blockElement = document.createElement('div');
            blockElement.className = `memory-block ${block.status}`;
            
            const width = (block.size / this.totalSize) * 100;
            blockElement.style.width = `${Math.max(width, 5)}%`;
            blockElement.style.minWidth = '80px';
            blockElement.style.height = '120px';

            const blockInfo = document.createElement('div');
            blockInfo.className = 'block-info';

            if (block.status === 'allocated') {
                const fragment = block.size - this.processes.get(block.processId)?.size;
                blockInfo.innerHTML = `
                    <div class="block-name">${block.processId}</div>
                    <div class="block-size">${block.size} MB</div>
                    ${fragment > 0 ? `<div style="font-size: 0.75em; opacity: 0.8;">Frag: ${fragment} MB</div>` : ''}
                `;
            } else {
                blockInfo.innerHTML = `
                    <div class="block-name">Free</div>
                    <div class="block-size">${block.size} MB</div>
                `;
            }

            blockElement.appendChild(blockInfo);
            container.appendChild(blockElement);
        });
    }

    updateStats() {
        const statsContainer = document.getElementById('stats');
        const processListContainer = document.getElementById('processList');

        let totalAllocated = 0;
        let totalFree = 0;
        let totalFragmentation = 0;
        let allocatedBlocks = 0;

        this.memory.forEach(block => {
            if (block.status === 'allocated') {
                const process = this.processes.get(block.processId);
                totalAllocated += block.size;
                totalFragmentation += block.size - (process ? process.size : 0);
                allocatedBlocks++;
            } else {
                totalFree += block.size;
            }
        });

        const utilization = ((totalAllocated / this.totalSize) * 100).toFixed(2);
        const fragmentationPercent = ((totalFragmentation / this.totalSize) * 100).toFixed(2);

        statsContainer.innerHTML = `
            <div class="stat-item">
                <span class="stat-label">Total Memory:</span>
                <span class="stat-value">${this.totalSize} MB</span>
            </div>
            <div class="stat-item">
                <span class="stat-label">Allocated:</span>
                <span class="stat-value">${totalAllocated} MB</span>
            </div>
            <div class="stat-item">
                <span class="stat-label">Free:</span>
                <span class="stat-value">${totalFree} MB</span>
            </div>
            <div class="stat-item">
                <span class="stat-label">Utilization:</span>
                <span class="stat-value">${utilization}%</span>
            </div>
            <div class="stat-item">
                <span class="stat-label">Fragmentation:</span>
                <span class="stat-value">${totalFragmentation} MB (${fragmentationPercent}%)</span>
            </div>
            <div class="stat-item">
                <span class="stat-label">Active Processes:</span>
                <span class="stat-value">${this.processes.size}</span>
            </div>
        `;

        processListContainer.innerHTML = '';
        if (this.processes.size === 0) {
            processListContainer.innerHTML = '<div class="empty-message">No processes allocated</div>';
        } else {
            this.processes.forEach(process => {
                const processElement = document.createElement('div');
                processElement.className = 'process-item';
                processElement.innerHTML = `
                    <div>
                        <div class="process-name">${process.name}</div>
                        <div class="process-details">Size: ${process.size} MB | Start: ${process.start} MB</div>
                    </div>
                `;
                processListContainer.appendChild(processElement);
            });
        }
    }
}

// Initialize the allocator when page loads
document.addEventListener('DOMContentLoaded', () => {
    const allocator = new MemoryAllocator();
    allocator.initializeMemory();
});

