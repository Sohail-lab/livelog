export class LogBuffer {
    maxSize;
    items = [];
    constructor(maxSize) {
        this.maxSize = maxSize;
    }
    add(entry) {
        this.items.push(entry);
        return this.items.length >= this.maxSize;
    }
    drain() {
        if (this.items.length === 0)
            return [];
        const batch = this.items;
        this.items = [];
        return batch;
    }
    isEmpty() {
        return this.items.length === 0;
    }
}
