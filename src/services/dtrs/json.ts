/** Public JSON transport boundary. Reject data JSON.stringify would silently lose. */
export function canonicalJson(input: unknown): string {
    const stack = new Set<object>();
    function encode(value: unknown): unknown {
        switch (typeof value) {
            case "string":
            case "boolean":
                return value;
            case "number":
                if (Number.isFinite(value)) return value === 0 ? 0 : value;
                break;
            case "object": {
                if (value === null) return null;
                if (stack.has(value)) break;
                const array = Array.isArray(value);
                const prototype = Object.getPrototypeOf(value);
                if (!array && prototype !== Object.prototype && prototype !== null) break;
                if (Object.getOwnPropertySymbols(value).length) break;
                const fields = Object.getOwnPropertyDescriptors(value);
                const keys = Object.keys(fields).filter((key) => !(array && key === "length"));
                for (const key of keys) {
                    const descriptor = fields[key]!;
                    if (!descriptor.enumerable || !("value" in descriptor)) throw new TypeError("Expected JSON data");
                    if (array && (!/^(0|[1-9]\d*)$/.test(key) || Number(key) >= value.length))
                        throw new TypeError("Unexpected array property");
                }
                stack.add(value);
                let output: unknown;
                if (array) {
                    output = Array.from({ length: value.length }, (_, index) => {
                        if (!fields[String(index)]) throw new TypeError("Sparse JSON array");
                        return encode(fields[String(index)]!.value);
                    });
                } else {
                    output = Object.fromEntries(keys.sort().map((key) => [key, encode(fields[key]!.value)]));
                }
                stack.delete(value);
                return output;
            }
        }
        throw new TypeError("Expected finite acyclic JSON data");
    }
    return JSON.stringify(encode(input));
}
