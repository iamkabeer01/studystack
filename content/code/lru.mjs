// Question 134: expected O(1) lookup and promotion.
export class LRU {
  constructor(capacity) {
    if (!Number.isInteger(capacity) || capacity < 0) throw new RangeError('Invalid capacity');
    this.capacity = capacity;
    this.nodes = new Map();
    this.head = {};
    this.tail = {prev: this.head};
    this.head.next = this.tail;
  }

  unlink(node) {
    node.prev.next = node.next;
    node.next.prev = node.prev;
  }

  promote(node) {
    node.prev = this.head;
    node.next = this.head.next;
    node.next.prev = node;
    this.head.next = node;
  }

  get(key) {
    const node = this.nodes.get(key);
    if (!node) return undefined;
    this.unlink(node);
    this.promote(node);
    return node.value;
  }

  put(key, value) {
    if (!this.capacity) return;
    const node = this.nodes.get(key) ?? {key};
    if (this.nodes.has(key)) this.unlink(node);
    node.value = value;
    this.nodes.set(key, node);
    this.promote(node);
    if (this.nodes.size > this.capacity) {
      const oldest = this.tail.prev;
      this.unlink(oldest);
      this.nodes.delete(oldest.key);
    }
  }
}
