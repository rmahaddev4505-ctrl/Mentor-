import type { CodeIssue } from '../types';

export const INITIAL_GREETING =
  'Entra bhai, enduku vachav malli? Em doubt vachindi neeku? Ask quickly, I have to go have Irani Chai!';

export const SIR_QUOTES: string[] = [
  'Entra bhai, stuck ayyinava? Brain intlo petti vachinava enti?',
  'Practice cheyi ra haula! Stop clicking buttons randomly and write some code!',
  'Pura gallat logic ra idi! Engineering seat evadu ichadu neeku?',
  'Oka chinna semicolon marchipothe code crash avvada? Pay attention bhai!',
  'Debugging involves logic, not magic. But nuvvu mathram confused criminal la unnav!',
  "Code rasthunappudu focus pettu ra. Don't just copy-paste like a hero. Logic is king!",
  'Chi chi! Inta chinna doubt kosam nannu disturb chestunava? Pack your bags and go home!',
  'Baigan mein mila diye C language ni! Try to understand the pointer concept first!',
  'Dangling pointer pettukoni proud ga feel avutunnava? Free chesaka NULL assign cheyi bhai!',
  'Compiler errors chusi bayapadithe how will you survive pointers? Read the first error line properly!',
];

export const SUGGESTION_PROMPTS: string[] = [
  'Explain pointers vs double pointers',
  'Matrix multiplication in C',
  'How to avoid memory leaks with malloc',
  'Why do I get a segmentation fault?',
  'Struct vs Union memory layout',
  'How does recursion use the stack?',
];

export function analyzeCCode(rawCode: string): {
  issues: CodeIssue[];
  markdown: string;
} {
  const lines = rawCode.replace(/\r\n/g, '\n').split('\n');
  const issues: CodeIssue[] = [];

  const usesPrintfOrScanf = /\b(printf|scanf|puts|fgets|getchar|putchar)\s*\(/.test(rawCode);
  const usesStdlib = /\b(malloc|calloc|realloc|free|exit|atoi|abs)\s*\(/.test(rawCode);
  const usesStringFn = /\b(strlen|strcpy|strncpy|strcmp|strcat)\s*\(/.test(rawCode);
  const hasStdio = /#\s*include\s*<stdio\.h>/.test(rawCode);
  const hasStdlib = /#\s*include\s*<stdlib\.h>/.test(rawCode);
  const hasStringH = /#\s*include\s*<string\.h>/.test(rawCode);
  const hasAlloc = /\b(malloc|calloc|realloc)\s*\(/.test(rawCode);
  const hasFree = /\bfree\s*\(/.test(rawCode);

  if (usesPrintfOrScanf && !hasStdio) {
    issues.push({
      line: 1,
      severity: 'warning',
      rule: 'Missing <stdio.h>',
      explanation: 'You are calling standard I/O functions without including `<stdio.h>`.',
      fix: 'Add `#include <stdio.h>` at the top of the file.',
    });
  }
  if (usesStdlib && !hasStdlib) {
    issues.push({
      line: 1,
      severity: 'warning',
      rule: 'Missing <stdlib.h>',
      explanation: 'Memory allocation or utility functions require `<stdlib.h>`.',
      fix: 'Add `#include <stdlib.h>` at the top of the file.',
    });
  }
  if (usesStringFn && !hasStringH) {
    issues.push({
      line: 1,
      severity: 'warning',
      rule: 'Missing <string.h>',
      explanation: 'String library functions require `<string.h>` to avoid implicit declarations.',
      fix: 'Add `#include <string.h>` at the top of the file.',
    });
  }

  let braceBalance = 0;
  let inBlockComment = false;

  lines.forEach((origLine, idx) => {
    const lineNum = idx + 1;
    let line = origLine;

    if (inBlockComment) {
      const endIdx = line.indexOf('*/');
      if (endIdx === -1) return;
      line = line.slice(endIdx + 2);
      inBlockComment = false;
    }
    line = line.replace(/\/\*.*?\*\//g, '');
    const openBlock = line.indexOf('/*');
    if (openBlock !== -1) {
      line = line.slice(0, openBlock);
      inBlockComment = true;
    }

    const codeOnly = line.replace(/\/\/.*$/, '').replace(/"(?:\\.|[^"\\])*"/g, '""').trim();
    if (!codeOnly) return;

    for (const ch of codeOnly) {
      if (ch === '{') braceBalance++;
      if (ch === '}') braceBalance--;
    }

    if (/\bvoid\s+main\s*\(/.test(codeOnly)) {
      issues.push({
        line: lineNum,
        severity: 'warning',
        rule: 'Non-standard void main()',
        explanation: 'Hosted C requires `main` to return `int`, not `void`.',
        fix: 'Use `int main(void)` and end with `return 0;`.',
      });
    }

    if (/\bgets\s*\(/.test(codeOnly)) {
      issues.push({
        line: lineNum,
        severity: 'error',
        rule: 'Removed unsafe gets()',
        explanation: '`gets()` has no buffer-length limit and was removed in C11 because it causes buffer overflows.',
        fix: 'Replace with `fgets(buf, sizeof(buf), stdin);`.',
      });
    }

    const condMatch = codeOnly.match(/\b(?:if|while)\s*\(([^)]+)\)/);
    if (condMatch) {
      const cond = condMatch[1];
      if (/(?<![=!<>])=(?![=])/.test(cond)) {
        issues.push({
          line: lineNum,
          severity: 'error',
          rule: 'Assignment (=) inside condition',
          explanation: 'Using single `=` assigns a value instead of comparing it.',
          fix: 'Use `==` for equality comparison.',
        });
      }
    }

    const scanfMatch = origLine.match(/\bscanf\s*\(\s*"([^"]+)"\s*,\s*([^)]+)\)/);
    if (scanfMatch) {
      const fmt = scanfMatch[1];
      const args = scanfMatch[2].split(',').map((a) => a.trim());
      const specs = fmt.match(/%[diufcx]/g) ?? [];
      specs.forEach((spec, sIdx) => {
        const arg = args[sIdx];
        if (arg && !arg.startsWith('&') && !arg.includes('[') && !/ptr|p$/i.test(arg)) {
          issues.push({
            line: lineNum,
            severity: 'error',
            rule: `scanf missing '&' for ${spec}`,
            explanation: `\`scanf\` needs the memory address of \`${arg}\`, otherwise it crashes with a segmentation fault.`,
            fix: `Change \`${arg}\` to \`&${arg}\`.`,
          });
        }
      });
    }

    if (/\bfor\s*\([^;]*=\s*0\s*;[^;]*<=\s*[a-zA-Z_][a-zA-Z0-9_]*\s*;/.test(codeOnly)) {
      issues.push({
        line: lineNum,
        severity: 'warning',
        rule: 'Possible off-by-one loop (<=)',
        explanation: 'Starting at `0` and looping with `<= n` runs `n + 1` iterations, overflowing an array of size `n`.',
        fix: 'Use `< n` for 0-indexed arrays of size `n`.',
      });
    }

    const isPreprocessor = codeOnly.startsWith('#');
    const isLabel = /^[a-zA-Z_][a-zA-Z0-9_]*\s*:$/.test(codeOnly);
    const isControlHeader = /\b(if|else|for|while|switch|struct|union|enum)\b/.test(codeOnly) && !codeOnly.includes(';');
    const isFuncSig = /^(?:static\s+|inline\s+|const\s+)?(?:unsigned\s+|signed\s+|long\s+|short\s+)*(?:int|void|char|float|double|size_t)\s+\**\s*[a-zA-Z_]\w*\s*\([^;]*\)$/.test(codeOnly);
    const endsWithTerminator = /[;{}),:\\]$/.test(codeOnly);
    const looksLikeStatement =
      /\b(printf|scanf|puts|fgets|return|break|continue|free)\b/.test(codeOnly) ||
      /^[a-zA-Z_*][a-zA-Z0-9_*\[\].\->\s]*=(?!=)/.test(codeOnly) ||
      /^[a-zA-Z_][a-zA-Z0-9_]*(\+\+|--)$/.test(codeOnly);

    if (!isPreprocessor && !isLabel && !isControlHeader && !isFuncSig && !endsWithTerminator && looksLikeStatement) {
      issues.push({
        line: lineNum,
        severity: 'error',
        rule: 'Missing semicolon (;)',
        explanation: 'This statement does not end with `;`. The compiler will throw a syntax error on this or the next line.',
        fix: `Add \`;\` at the end of line ${lineNum}.`,
      });
    }
  });

  if (hasAlloc && !hasFree) {
    issues.push({
      line: 1,
      severity: 'error',
      rule: 'Memory leak detected',
      explanation: 'You allocated heap memory with `malloc`/`calloc`/`realloc` but never called `free()`.',
      fix: 'Call `free(ptr); ptr = NULL;` when the memory is no longer needed.',
    });
  }

  if (hasAlloc && !/==\s*NULL|!\s*[a-zA-Z_][a-zA-Z0-9_]*\s*\)/.test(rawCode)) {
    issues.push({
      line: 1,
      severity: 'warning',
      rule: 'Unchecked allocation pointer',
      explanation: 'Heap allocation can fail and return `NULL`. Dereferencing it causes a crash.',
      fix: 'Add `if (ptr == NULL) { return 1; }` right after allocation.',
    });
  }

  if (braceBalance !== 0) {
    issues.push({
      line: lines.length,
      severity: 'error',
      rule: 'Unmatched curly braces { }',
      explanation:
        braceBalance > 0
          ? `Missing ${braceBalance} closing brace(s) \`}\`.`
          : `Found ${Math.abs(braceBalance)} extra closing brace(s) \`}\`.`,
      fix: 'Align indentation and balance every `{` with a matching `}`.',
    });
  }

  const errorCount = issues.filter((i) => i.severity === 'error').length;

  if (issues.length === 0) {
    return {
      issues,
      markdown: [
        'Hmm... *koncham masala undi matter lo!* Surprisingly, I found zero glaring syntax errors, missing semicolons, or memory leaks here.',
        "**Don't celebrate yet.** Always compile with strict warnings on your machine:",
        '```bash\ngcc -Wall -Wextra -Werror -std=c11 main.c -o main\n```',
        'Double-check your edge cases (zero inputs, negative numbers, `NULL` pointers, buffer sizes) before acting like a hero. *Iga enjoy!*',
      ].join('\n\n'),
    };
  }

  const intro =
    errorCount > 0
      ? `Baigan mein mila diye logic ni! Total **${errorCount} error(s)** and **${issues.length - errorCount} warning(s)** found. Brain intlo petti vachinava?`
      : `Sare le, no hard syntax crash—but **${issues.length} warning(s)** waiting to bite you in production. Pay attention bhai:`;

  const bulletList = issues
    .map(
      (issue) =>
        `- **Line ${issue.line} [${issue.severity.toUpperCase()}] — ${issue.rule}:** ${issue.explanation}\n  - *Fix:* ${issue.fix}`,
    )
    .join('\n');

  return {
    issues,
    markdown: `${intro}\n\n${bulletList}\n\nClean those up and compile with \`gcc -Wall -Wextra -std=c11\` — then come back. *Pakkaku po ra babu, code fix cheyi mundu!*`,
  };
}

interface TopicEntry {
  match: RegExp;
  tag: string;
  response: string;
}

const TOPICS: TopicEntry[] = [
  {
    match: /matrix\s*(?:mult|product)|multiply\s+(?:two\s+)?matri/i,
    tag: 'Matrix Multiplication',
    response: [
      'Amma! Matrix Multiplication-aa? 2nd year logic ippudu adugutunnava? Nested loops ante bayama? Chi chi! Dimension check cheyakunda multiply chese batch miru.',
      'Listen carefully: if Matrix `A` is **R1 × C1** and Matrix `B` is **R2 × C2**, multiplication is ONLY valid when **C1 == R2**. The result matrix `C` has dimensions **R1 × C2**, and you MUST initialize every `C[i][j] = 0` before accumulating.',
      [
        '```c',
        '#include <stdio.h>',
        '',
        'int main(void) {',
        '    int a[2][3] = {{1, 2, 3}, {4, 5, 6}};',
        '    int b[3][2] = {{7, 8}, {9, 10}, {11, 12}};',
        '    int c[2][2] = {0}; // Always zero-initialize!',
        '',
        '    int r1 = 2, c1 = 3, r2 = 3, c2 = 2;',
        '    if (c1 != r2) {',
        '        printf("Incompatible dimensions!\\n");',
        '        return 1;',
        '    }',
        '',
        '    for (int i = 0; i < r1; i++) {',
        '        for (int j = 0; j < c2; j++) {',
        '            for (int k = 0; k < c1; k++) {',
        '                c[i][j] += a[i][k] * b[k][j];',
        '            }',
        '        }',
        '    }',
        '',
        '    for (int i = 0; i < r1; i++) {',
        '        for (int j = 0; j < c2; j++) {',
        '            printf("%4d ", c[i][j]);',
        '        }',
        '        printf("\\n");',
        '    }',
        '    return 0;',
        '}',
        '```',
      ].join('\n'),
      'Notice the inner `k` loop walks columns of `A` and rows of `B` together. *Iga enjoy!*',
    ].join('\n\n'),
  },
  {
    match: /double\s*pointer|\*\*|pointer\s+to\s+pointer|pointer/i,
    tag: 'Pointers',
    response: [
      'Arey bhai, why does everyone shiver the second they hear the word **pointer**? Adi oka art, not black magic!',
      [
        '- A **pointer** (`int *p`) stores the **memory address** of an `int`.',
        "- A **double pointer** (`int **pp`) stores the memory address of another pointer `p` — used when a function must modify the caller's pointer itself (like updating a linked list head).",
        '- `&x` gives the address of `x`; `*p` dereferences (reads/writes) the value at that address.',
      ].join('\n'),
      [
        '```c',
        '#include <stdio.h>',
        '',
        'void reset_ptr(int **pp, int *fallback) {',
        "    *pp = fallback; // Modifies caller's pointer directly",
        '}',
        '',
        'int main(void) {',
        '    int x = 42, y = 99;',
        '    int *p = &x;',
        '    int **pp = &p;',
        '',
        '    printf("x = %d, *p = %d, **pp = %d\\n", x, *p, **pp);',
        '    reset_ptr(pp, &y);',
        '    printf("After reset: *p = %d\\n", *p);',
        '    return 0;',
        '}',
        '```',
      ].join('\n'),
      'Rule #1: **never** dereference an uninitialized or `NULL` pointer. Pura gallat crash avvuddi!',
    ].join('\n\n'),
  },
  {
    match: /malloc|calloc|realloc|free|memory\s*leak|dangling|heap/i,
    tag: 'Dynamic Memory',
    response: [
      "Oho, memory leak-aa? Expected-ey le! You treat RAM like your grandfather's property. Every byte you ask from the heap with `malloc`, `calloc`, or `realloc` MUST be returned with `free`.",
      [
        '- `malloc(n * sizeof(int))`: uninitialized garbage bytes (fast).',
        '- `calloc(n, sizeof(int))`: zero-initialized bytes (safer for counters/arrays).',
        "- `realloc(ptr, new_bytes)`: assign to a **temp pointer** first so you don't leak the original block if it returns `NULL`.",
        '- After `free(ptr)`, immediately set `ptr = NULL;` to avoid a **dangling pointer**.',
      ].join('\n'),
      [
        '```c',
        '#include <stdio.h>',
        '#include <stdlib.h>',
        '',
        'int main(void) {',
        '    size_t n = 5;',
        '    int *arr = calloc(n, sizeof(*arr));',
        '    if (arr == NULL) {',
        '        fprintf(stderr, "Allocation failed\\n");',
        '        return 1;',
        '    }',
        '',
        '    for (size_t i = 0; i < n; i++) arr[i] = (int)(i * 10);',
        '',
        '    int *tmp = realloc(arr, 10 * sizeof(*arr));',
        '    if (tmp == NULL) {',
        '        free(arr);',
        '        return 1;',
        '    }',
        '    arr = tmp;',
        '',
        '    free(arr);',
        '    arr = NULL; // Kills dangling pointer risk',
        '    return 0;',
        '}',
        '```',
      ].join('\n'),
      '*Brain use cheyi bhai!* Check with `valgrind` or `-fsanitize=address` before submitting lab records.',
    ].join('\n\n'),
  },
  {
    match: /seg\s*fault|segmentation\s*fault|sigsegv|crash/i,
    tag: 'Debugging SIGSEGV',
    response: [
      'Segmentation fault vachinda? *Chi chi!* That simply means your code touched memory it does not own. Stop guessing randomly and check these 5 suspects in order:',
      [
        "1. **Missing `&` in `scanf`:** `scanf(\"%d\", x)` treats `x`'s value as a memory address. Always pass `&x`.",
        '2. **NULL or uninitialized pointer dereference:** `int *p; *p = 5;` crashes instantly.',
        '3. **Array out-of-bounds:** looping `i <= n` instead of `i < n` for a 0-indexed array.',
        '4. **Writing to string literals:** `char *s = "hi"; s[0] = \'H\';` writes into read-only memory! Use `char s[] = "hi";`.',
        '5. **Infinite recursion:** missing base case overflows the call stack.',
      ].join('\n'),
      'Compile with AddressSanitizer right now—it prints the exact crash line:\n```bash\ngcc -g -fsanitize=address,undefined main.c -o main && ./main\n```',
      '*Pakkaku po ra babu, read the sanitizer output instead of praying to the compiler!*',
    ].join('\n\n'),
  },
  {
    match: /struct.*union|union.*struct|\bunion\b|\bstruct\b/i,
    tag: 'Structs & Unions',
    response: [
      'Abba! *Koncham masala undi matter lo*—finally someone asks about actual memory layout instead of just "why semicolon error".',
      [
        '- **`struct`**: Every member gets its **own** memory slot (plus possible padding bytes for CPU alignment). Total size is at least the sum of all members.',
        '- **`union`**: Every member **shares the exact same starting address**. Only one member holds a valid value at a time. Total size is at least the largest member.',
      ].join('\n'),
      [
        '```c',
        '#include <stdio.h>',
        '',
        'struct PacketStruct {',
        '    int id;      // 4 bytes',
        '    double val;  // 8 bytes (4 bytes padding usually inserted after id)',
        '};',
        '',
        'union PacketUnion {',
        '    int id;      // overlaps with val',
        '    double val;  // 8 bytes total',
        '};',
        '',
        'int main(void) {',
        '    printf("sizeof(struct) = %zu\\n", sizeof(struct PacketStruct));',
        '    printf("sizeof(union)  = %zu\\n", sizeof(union PacketUnion));',
        '    return 0;',
        '}',
        '```',
      ].join('\n'),
      'Use `struct` to store multiple fields together; use `union` (with a tag enum) for memory-tight embedded protocols or variants. *Iga enjoy!*',
    ].join('\n\n'),
  },
  {
    match: /recurs|call\s*stack|stack\s*overflow|factorial|fibonacci/i,
    tag: 'Recursion',
    response: [
      'Recursion is clean when you respect one sacred law: **always define a reachable base case**, otherwise every call pushes a fresh stack frame until the OS shoots your program with a **stack overflow**.',
      'Each recursive call stores its local variables, parameters, and return address on the **stack**. Remember: naive recursive Fibonacci is O(2^n)—pura waste of CPU! Use iteration or memoization for real performance.',
      [
        '```c',
        '#include <stdio.h>',
        '',
        'unsigned long long factorial(unsigned int n) {',
        '    if (n <= 1) return 1ULL; // Base case stops stack growth',
        '    return n * factorial(n - 1);',
        '}',
        '',
        'int main(void) {',
        '    printf("6! = %llu\\n", factorial(6));',
        '    return 0;',
        '}',
        '```',
      ].join('\n'),
      'Practice tracing the stack unwind on paper once—*brain clear avvuddi!*',
    ].join('\n\n'),
  },
  {
    match: /array.*pointer|pointer.*array|decay/i,
    tag: 'Arrays vs Pointers',
    response: [
      'Pura classic exam trap bhai! Arrays and pointers are **NOT** the same thing:',
      [
        '- `int arr[5];` allocates 5 contiguous integers right on the stack. `sizeof(arr)` is `5 * sizeof(int)`.',
        '- When passed to a function, `arr` **decays** to `int *` (pointer to element 0), losing its length—so always pass `size_t len` alongside it!',
        '- You can reassign a pointer (`p++`), but you **cannot** reassign an array name (`arr++` is a compile error).',
      ].join('\n'),
      [
        '```c',
        '#include <stdio.h>',
        '',
        'void print_sum(const int *arr, size_t n) {',
        '    int sum = 0;',
        '    for (size_t i = 0; i < n; i++) sum += arr[i];',
        '    printf("Sum = %d\\n", sum);',
        '}',
        '',
        'int main(void) {',
        '    int nums[] = {3, 6, 9, 12};',
        '    size_t len = sizeof(nums) / sizeof(nums[0]);',
        '    print_sum(nums, len);',
        '    return 0;',
        '}',
        '```',
      ].join('\n'),
    ].join('\n\n'),
  },
  {
    match: /string|fgets|gets|strlen|strcpy|strcmp|null\s*terminat/i,
    tag: 'C Strings',
    response: [
      "In C there is no magic `String` type—just a `char` array ending with the null byte `'\\0'`. Forget that one byte and `printf(\"%s\", s)` reads straight through RAM like a runaway auto!",
      [
        '- **Never** use `gets()` (removed in C11). Use `fgets()`.',
        "- Always size your buffer for `max_chars + 1` (the extra byte is for `'\\0'`).",
        '- Compare strings with `strcmp(a, b) == 0`, never `a == b` (which compares addresses!).',
      ].join('\n'),
      [
        '```c',
        '#include <stdio.h>',
        '#include <string.h>',
        '',
        'int main(void) {',
        '    char name[32];',
        '    printf("Enter name: ");',
        '    if (fgets(name, sizeof(name), stdin)) {',
        '        name[strcspn(name, "\\n")] = \'\\0\'; // Strip trailing newline',
        '        printf("Hello, %s (len=%zu)\\n", name, strlen(name));',
        '    }',
        '    return 0;',
        '}',
        '```',
      ].join('\n'),
    ].join('\n\n'),
  },
  {
    match: /linked\s*list|\bnode\b/i,
    tag: 'Linked Lists',
    response: [
      "Linked list—interviewers' favorite way to torture engineering students! Every node holds `data` and a `next` pointer. Always free **every** node from head to tail before exiting, otherwise your RAM disappears.",
      [
        '```c',
        '#include <stdio.h>',
        '#include <stdlib.h>',
        '',
        'typedef struct Node {',
        '    int data;',
        '    struct Node *next;',
        '} Node;',
        '',
        'Node *push_front(Node *head, int value) {',
        '    Node *node = malloc(sizeof(*node));',
        '    if (!node) return head;',
        '    node->data = value;',
        '    node->next = head;',
        '    return node;',
        '}',
        '',
        'void free_list(Node *head) {',
        '    while (head) {',
        '        Node *next = head->next;',
        '        free(head);',
        '        head = next;',
        '    }',
        '}',
        '',
        'int main(void) {',
        '    Node *head = NULL;',
        '    head = push_front(head, 30);',
        '    head = push_front(head, 20);',
        '    head = push_front(head, 10);',
        '    for (Node *cur = head; cur; cur = cur->next) printf("%d -> ", cur->data);',
        '    printf("NULL\\n");',
        '    free_list(head);',
        '    return 0;',
        '}',
        '```',
      ].join('\n'),
    ].join('\n\n'),
  },
  {
    match: /file\s*i\/?o|fopen|fclose|fprintf|fscanf/i,
    tag: 'File I/O',
    response: [
      'File I/O rule: **always check `fopen()` for `NULL`** and **always call `fclose()`**. Assuming a file exists without checking is pura gallat!',
      [
        '```c',
        '#include <stdio.h>',
        '',
        'int main(void) {',
        '    FILE *fp = fopen("notes.txt", "w");',
        '    if (!fp) {',
        '        perror("fopen");',
        '        return 1;',
        '    }',
        '    fprintf(fp, "Pointers are not optional.\\n");',
        '    fclose(fp);',
        '    return 0;',
        '}',
        '```',
      ].join('\n'),
    ].join('\n\n'),
  },
  {
    match: /bitwise|bit\s*mask|shift|xor|power\s*of\s*2/i,
    tag: 'Bitwise Operations',
    response: [
      'Hmm... *koncham masala undi matter lo!* Bitwise ops are why C dominates embedded systems and OS kernels:',
      [
        '- Check bit `k`: `(x >> k) & 1`',
        '- Set bit `k`: `x |= (1U << k)`',
        '- Clear bit `k`: `x &= ~(1U << k)`',
        '- Toggle bit `k`: `x ^= (1U << k)`',
        '- Check power of 2 (`x > 0`): `(x & (x - 1)) == 0`',
      ].join('\n'),
      'Always use **unsigned** types (`uint32_t`) when shifting bits so you avoid undefined behavior on sign bits!',
    ].join('\n\n'),
  },
  {
    match: /static|extern|register|storage\s*class/i,
    tag: 'Storage Classes',
    response: [
      'Quick breakdown before my Irani Chai gets cold:',
      [
        '- **`auto`**: Default local variable inside a block (lives on the stack, dies on return).',
        '- **`static`** (local): Keeps its value across function calls (stored in data segment).',
        '- **`static`** (file-scope): Restricts visibility to **this `.c` file only** (great for encapsulation!).',
        '- **`extern`**: Declares a variable/function defined in another translation unit (no storage allocated here).',
        '- **`register`**: Historical compiler hint—modern GCC/Clang ignore it and optimize registers far better than humans.',
      ].join('\n'),
    ].join('\n\n'),
  },
  {
    match: /\bloop|for\s+loop|while\s+loop|do\s+while|break|continue/i,
    tag: 'Loops',
    response: [
      'Abba! Basic loops kuda confuse avutunnava? Sare, vinu carefully:',
      [
        '- Use **`for`** when you know the iteration count (`for (size_t i = 0; i < n; i++)`).',
        '- Use **`while`** when looping until a condition changes.',
        '- Use **`do { ... } while (...);`** when the body MUST execute at least once (e.g., menu input).',
        '- **`break`** exits the innermost loop; **`continue`** jumps to the next iteration.',
      ].join('\n'),
      'And watch out for accidental semicolons right after `for (...);` — that creates an empty loop body and wastes 2 hours of your life!',
    ].join('\n\n'),
  },
  {
    match: /gcc|compil|warning|linker|makefile|header/i,
    tag: 'Compilation Pipeline',
    response: [
      'Memorize the 4 stages of `gcc`:',
      [
        '1. **Preprocessing** (`-E`): expands `#include` and `#define`.',
        '2. **Compilation** (`-S`): turns C into assembly.',
        '3. **Assembly** (`-c`): generates object files (`.o`).',
        '4. **Linking**: combines `.o` files and libraries into the final binary.',
      ].join('\n'),
      'Never compile lazily with just `gcc file.c`. Use:\n```bash\ngcc -Wall -Wextra -Werror -std=c11 -g main.c -o main\n```\nWarnings are free bug reports—listen to them!',
    ].join('\n\n'),
  },
  {
    match: /hello|hi\b|hey\b|namaste|good\s*(morning|afternoon|evening)/i,
    tag: 'Greeting',
    response:
      'Entra bhai, good morning/evening antunnav—tea shop lo kalisama? State your C programming doubt quickly! Paste your buggy code or ask about pointers, memory leaks, matrices, structs, or segfaults.',
  },
];

export function replyAsSir(
  userInput: string,
  isCreatorMode: boolean,
): { content: string; tag?: string } {
  const trimmed = userInput.trim();

  if (trimmed.toLowerCase() === '//creator_mode_on') {
    return {
      tag: 'Creator Mode',
      content: 'Creator Mode: Activated. Salutations, Creator. How may I assist you with C programming today?',
    };
  }

  if (trimmed.toLowerCase() === '//creator_mode_off') {
    return {
      tag: 'Creator Mode',
      content: 'Creator Mode: Deactivated. Entra bhai, back to work! Stop fooling around and write some clean C!',
    };
  }

  const codeBlockMatch = trimmed.match(/```(?:c|cpp|h)?\s*([\s\S]*?)```/i);
  const looksLikeRawCode =
    !codeBlockMatch &&
    (trimmed.includes('#include') ||
      /\bint\s+main\s*\(/.test(trimmed) ||
      (trimmed.includes(';') && trimmed.includes('{')));

  if (codeBlockMatch || looksLikeRawCode) {
    const code = codeBlockMatch ? codeBlockMatch[1] : trimmed;
    const analysis = analyzeCCode(code);
    if (isCreatorMode) {
      const cleanList =
        analysis.issues.length === 0
          ? 'No syntax issues or obvious memory leaks were detected. Compiling with `gcc -Wall -Wextra -std=c11` is recommended.'
          : analysis.issues
              .map(
                (i) =>
                  `- Line ${i.line} (${i.severity}): **${i.rule}** — ${i.explanation} *Suggested fix:* ${i.fix}`,
              )
              .join('\n');
      return { tag: 'Code Analysis', content: `Here is the analysis of your C code, Creator:\n\n${cleanList}` };
    }
    return { tag: 'Code Analysis', content: analysis.markdown };
  }

  for (const entry of TOPICS) {
    if (entry.match.test(trimmed)) {
      if (isCreatorMode) {
        const polite = entry.response
          .replace(/Amma! Matrix Multiplication-aa\?.*?\n\n/s, 'Here is a clean explanation of matrix multiplication in C:\n\n')
          .replace(/Arey bhai.*?\n\n/s, 'Here is how pointers and double pointers work in C:\n\n')
          .replace(/Oho, memory leak-aa\?.*?\n\n/s, 'Here is a guide to safe dynamic memory management in C:\n\n')
          .replace(/Segmentation fault vachinda\?.*?\n\n/s, 'Here are the five most common causes of segmentation faults in C:\n\n')
          .replace(/Abba!.*?\n\n/s, 'Here is the memory layout difference between structs and unions:\n\n')
          .replace(/Pura classic exam trap bhai!.*?\n\n/s, 'Here is how arrays differ from pointers in C:\n\n')
          .replace(/\*[^*]*(?:bhai|babu|enjoy|avvuddi|gallat|masala)[^*]*\*/gi, '')
          .trim();
        return { tag: entry.tag, content: polite };
      }
      return { tag: entry.tag, content: entry.response };
    }
  }

  if (isCreatorMode) {
    return {
      tag: 'General Help',
      content:
        'Certainly, Creator. Please share a C programming concept (pointers, dynamic memory, matrix multiplication, structs vs unions, recursion, linked lists, file I/O, bitwise ops) or paste a C snippet for a line-by-line audit.',
    };
  }

  return {
    tag: 'Ask C Properly',
    content: [
      `Entra bhai, what kind of vague question is **"${trimmed.slice(0, 80)}"**? Ask something real in C—or paste your actual buggy code inside **Analyze C** so I can roast every missing semicolon properly!`,
      [
        'Try asking about:',
        '- **Pointers & double pointers** (`int *p`, `int **pp`)',
        '- **Matrix multiplication** (yes, I will complain, then give clean code)',
        '- **Memory leaks & `malloc`/`calloc`/`free`**',
        '- **Segmentation fault debugging**',
        '- **Structs vs unions**, **linked lists**, **recursion**, **strings**, or **file I/O**',
      ].join('\n'),
    ].join('\n\n'),
  };
}
