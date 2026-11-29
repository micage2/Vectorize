class RingBuffer {
    #data;
    #capacity;
    #head;  // next write position
    #tail;  // next read position
    #count;
    #isEmpty;

    constructor(capacity) {
        this.#capacity = capacity;
        this.#data = new Array(capacity);
        this.#head = 0;
        this.#tail = 0;
        this.#count = 0;
    }

    get length() { return this.#count; }
    get isEmpty() { return this.#count === 0; }
    get isFull() { return this.#count === this.#capacity; }

    pushBack(item) {
        if (this.#count === this.#capacity) throw new Error("full");
        this.#data[this.#head] = item;
        this.#head = (this.#head + 1) % this.#capacity;
        this.#count++;
    }

    pushFront(item) {
        if (this.#count === this.#capacity) throw new Error("full");
        this.#head = (this.#head - 1 + this.#capacity) % this.#capacity;
        this.#data[this.#head] = item;
        this.#count++;
    }

    popBack() {
        if (this.#isEmpty) throw new Error("empty");
        this.#count--;
        const val = this.#data[this.#head - 1 < 0 ? this.#capacity - 1 : this.#head - 1];
        this.#head = this.#head - 1 < 0 ? this.#capacity - 1 : this.#head - 1;
        return val;
    }

    popFront() {
        if (this.#count === 0) throw new Error("empty");
        this.#count--;
        const val = this.#data[this.#tail];
        this.#tail = (this.#tail + 1) % this.#capacity;
        return val;
    }

    peekFront() { return this.#data[this.#tail]; }
    peekBack() { return this.#data[(this.#head - 1 + this.#capacity) % this.#capacity]; }

    finish() {
        const result = new Array(this.#count);
        for (let i = 0; i < this.#count; i++) {
            result[i] = this.#data[(this.#tail + i) % this.#capacity];
        }
        return result;
    }
}