import { PrismaClient } from '@prisma/client';
import pkg from 'pg';
const { Pool } = pkg;
import { PrismaPg } from '@prisma/adapter-pg';

const connectionString =
  process.env.DATABASE_URL || 'postgresql://admin:password123@localhost:5432/learning_platform';

const pool = new Pool({ connectionString });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log('Seeding production-like data...');

  // --- Clean up existing data (optional, but good for fresh tests) ---
  await prisma.interviewResponse.deleteMany();
  await prisma.interviewQuestion.deleteMany();
  await prisma.interviewSession.deleteMany();
  await prisma.reviewState.deleteMany();
  await prisma.topicSelection.deleteMany();
  await prisma.item.deleteMany();
  await prisma.topic.deleteMany();
  await prisma.skill.deleteMany();

  // ---------------------------------------------------------------------------
  // 1. JavaScript Skill
  // ---------------------------------------------------------------------------
  const jsSkill = await prisma.skill.create({
    data: { name: 'JavaScript', slug: 'javascript' },
  });

  const jsTopic1 = await prisma.topic.create({
    data: {
      skillId: jsSkill.id,
      title: 'Variables and Scoping',
      difficultyTier: 1,
      orderIndex: 1,
      lessonText: `
# Variables and Scoping in JavaScript

In modern JavaScript (ES6+), we have three ways to declare variables: \`var\`, \`let\`, and \`const\`.

## 1. \`var\` (Legacy)
- **Scope:** Function-scoped.
- **Hoisting:** Hoisted to the top of its scope and initialized with \`undefined\`.
- **Re-declaration:** Allowed.
*Avoid using \`var\` in modern code.*

## 2. \`let\`
- **Scope:** Block-scoped (e.g., inside an \`if\` statement or \`for\` loop).
- **Hoisting:** Hoisted, but sits in the "Temporal Dead Zone" (TDZ) until the declaration is executed.
- **Re-declaration:** Not allowed in the same scope.

## 3. \`const\`
- **Scope:** Block-scoped.
- **Assignment:** Must be initialized upon declaration and cannot be reassigned.
- **Note:** For objects and arrays, \`const\` does not make the values immutable. You can still mutate their properties.

### Quick Example
\`\`\`javascript
function scopingExample() {
  if (true) {
    var a = 1;
    let b = 2;
    const c = 3;
  }
  console.log(a); // 1
  console.log(b); // ReferenceError: b is not defined
}
\`\`\`
      `,
    },
  });

  await prisma.item.createMany({
    data: [
      {
        topicId: jsTopic1.id,
        type: 'PRACTICAL',
        contentPayload: {
          prompt:
            'Write a function `testScope()` that declares a block-scoped variable `x` inside an if block, and attempts to return it outside the if block. What error is thrown?',
          expectedOutput:
            'ReferenceError: x is not defined. Since `x` is declared using `let` or `const` inside a block, it is inaccessible outside of it.',
        },
      },
      {
        topicId: jsTopic1.id,
        type: 'PRACTICAL',
        contentPayload: {
          prompt:
            'Declare an object using `const` and mutate one of its properties. Explain why this works.',
          expectedOutput:
            '`const obj = { key: "value" }; obj.key = "new value";`\n\nThis works because `const` only prevents reassignment of the variable identifier. The object itself remains mutable in memory.',
        },
      },
    ],
  });

  const jsTopic2 = await prisma.topic.create({
    data: {
      skillId: jsSkill.id,
      title: 'Closures',
      difficultyTier: 2,
      orderIndex: 2,
      lessonText: `
# Closures

A **closure** is the combination of a function bundled together (enclosed) with references to its surrounding state (the lexical environment).

In other words, a closure gives you access to an outer function's scope from an inner function.

## How it works
Whenever you declare a function inside another function, the inner function retains access to the variables of the outer function, even after the outer function has finished executing.

\`\`\`javascript
function makeCounter() {
  let count = 0; // Private state
  
  return function() {
    count++;
    return count;
  };
}

const counter = makeCounter();
console.log(counter()); // 1
console.log(counter()); // 2
\`\`\`

## Common Use Cases
1. **Data Privacy:** Creating private variables that cannot be manipulated from the outside.
2. **Function Factories:** Creating specialized functions based on arguments passed to an outer function.
3. **Event Handlers & Callbacks:** Retaining state when executing async code.
      `,
    },
  });

  await prisma.item.createMany({
    data: [
      {
        topicId: jsTopic2.id,
        type: 'PRACTICAL',
        contentPayload: {
          prompt:
            'Write a `createGreeting(greeting)` function that returns a new function taking a `name` and logging the greeting. e.g. `const sayHello = createGreeting("Hello")`',
          expectedOutput:
            '```javascript\nfunction createGreeting(greeting) {\n  return function(name) {\n    console.log(`${greeting}, ${name}!`);\n  }\n}\n```\nThe inner function forms a closure over the `greeting` variable.',
        },
      },
    ],
  });

  // ---------------------------------------------------------------------------
  // 2. React Skill
  // ---------------------------------------------------------------------------
  const reactSkill = await prisma.skill.create({
    data: { name: 'React', slug: 'react' },
  });

  const reactTopic1 = await prisma.topic.create({
    data: {
      skillId: reactSkill.id,
      title: 'State Management with useState',
      difficultyTier: 1,
      orderIndex: 1,
      lessonText: `
# The \`useState\` Hook

\`useState\` is a React Hook that lets you add a state variable to your component.

## Basic Usage

\`\`\`jsx
import { useState } from 'react';

function Counter() {
  const [count, setCount] = useState(0);

  return (
    <button onClick={() => setCount(count + 1)}>
      You clicked {count} times
    </button>
  );
}
\`\`\`

## Updater Functions
If the new state depends on the previous state, you should pass an updater function to \`setState\` to guarantee you are working with the freshest state.

\`\`\`jsx
// BAD: Might batch and miss updates
setCount(count + 1);

// GOOD: Safely derives next state from previous
setCount(prev => prev + 1);
\`\`\`
      `,
    },
  });

  await prisma.item.createMany({
    data: [
      {
        topicId: reactTopic1.id,
        type: 'PRACTICAL',
        contentPayload: {
          prompt:
            'Write a simple React component that toggles a boolean state `isToggled` using a button, and renders "ON" or "OFF" based on the state.',
          expectedOutput:
            '```jsx\nfunction Toggle() {\n  const [isToggled, setIsToggled] = useState(false);\n  return (\n    <button onClick={() => setIsToggled(prev => !prev)}>\n      {isToggled ? "ON" : "OFF"}\n    </button>\n  );\n}\n```',
        },
      },
    ],
  });

  console.log('Database seeded successfully!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
