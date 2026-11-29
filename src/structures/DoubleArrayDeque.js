
export default
class DoubleArrayDeque {
    #front = [];
    #back = [];

    static concat(p1, p2) {
        const p = new DoubleArrayDeque();
        p.#front = p1.toReversed();
        p.#back = [...p2];
        return p;
    }

    peekFront() { return this.#front.length ? this.#front.at(-1) : this.#back[0]; }
    
    peekBack()  { return this.#back.length  ? this.#back.at(-1)  : this.#front[0]; }

    pushFront(item) {
        Array.isArray(item) ?
            this.#front = this.#front.concat(item) :
            this.#front.push(item);
    }
    
    pushBack(item) {
        Array.isArray(item) ?
            this.#back = this.#back.concat(item) :
            this.#back.push(item);
    }

    get length() {
        return this.#front.length + this.#back.length;
    }

    finish() {
        const f = this.#front, b = this.#back;
        return f.toReversed().concat(b);
    }
}