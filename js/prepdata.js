/* =====================================================================
   JARVIS — Built-in Revision Vault (Flashcards) & Level 1-7 Coding Bank
   Core Java & OOPs • Spring & Spring Boot • Aptitude Shortcuts • DSA
   ===================================================================== */

window.JARVIS_FLASHCARDS = [
  // Core Java & OOPs
  { id: 'fc_j1', cat: 'Core Java & OOPs', q: 'Why is Java platform independent?', a: 'Java compiles source code into platform-neutral bytecode (.class) instead of OS-specific machine code. Any OS with a compatible JVM can execute that exact bytecode.' },
  { id: 'fc_j2', cat: 'Core Java & OOPs', q: 'Differentiate between JDK, JRE, and JVM.', a: 'JVM executes bytecode; JRE bundles JVM + core runtime libraries to run apps; JDK includes JRE + development tools (javac, debugger) to write and compile code.' },
  { id: 'fc_j3', cat: 'Core Java & OOPs', q: 'Difference between == and equals() in Java?', a: '== compares primitive values or object memory references. equals() is a method overridden by classes like String to compare logical content/value.' },
  { id: 'fc_j4', cat: 'Core Java & OOPs', q: 'What are the 4 pillars of OOP in Java?', a: 'Encapsulation (data hiding via private fields + getters/setters), Inheritance (IS-A reuse), Polymorphism (overloading & overriding), and Abstraction (hiding internals via abstract classes/interfaces).' },
  { id: 'fc_j5', cat: 'Core Java & OOPs', q: 'Method Overloading vs Method Overriding?', a: 'Overloading happens within the same class with different parameters (compile-time polymorphism). Overriding happens in a subclass with the exact same signature (runtime polymorphism).' },
  { id: 'fc_j6', cat: 'Core Java & OOPs', q: 'Abstract Class vs Interface?', a: 'Abstract classes can hold constructors, instance fields, and any access modifier (single inheritance). Interfaces hold constants, abstract/default/static methods, have no constructors, and support multiple inheritance.' },
  { id: 'fc_j7', cat: 'Core Java & OOPs', q: 'String vs StringBuilder vs StringBuffer?', a: 'String is immutable (stored in String Constant Pool). StringBuilder is mutable and fast (not thread-safe). StringBuffer is mutable and synchronized (thread-safe).' },
  { id: 'fc_j8', cat: 'Core Java & OOPs', q: 'Difference between final, finally, and finalize()?', a: 'final locks variables/methods/classes; finally is a block that always executes after try-catch for cleanup; finalize() was a legacy GC hook (deprecated in Java 9+).' },
  { id: 'fc_j9', cat: 'Core Java & OOPs', q: 'How does HashMap work internally?', a: 'HashMap computes key.hashCode() to pick a bucket index, stores Entry/Node objects, resolves collisions via linked lists (converted to Red-Black Trees after 8 nodes in Java 8+), and resizes at 0.75 load factor.' },
  { id: 'fc_j10', cat: 'Core Java & OOPs', q: 'Checked vs Unchecked Exceptions?', a: 'Checked exceptions (IOException, SQLException) are verified at compile time and must be caught or declared. Unchecked exceptions (NullPointerException, ArithmeticException) extend RuntimeException and occur at runtime.' },
  { id: 'fc_j11', cat: 'Core Java & OOPs', q: 'Composition vs Aggregation (HAS-A)?', a: 'Composition is strong ownership where the child cannot exist without the parent (House & Room). Aggregation is weaker association where child objects exist independently (Department & Teacher).' },
  { id: 'fc_j12', cat: 'Core Java & OOPs', q: 'Upcasting, Downcasting & instanceof?', a: 'Upcasting assigns a subclass object to a superclass reference implicitly (enables runtime polymorphism). Downcasting casts back explicitly—always verify with instanceof first to prevent ClassCastException.' },

  // Spring & Spring Boot
  { id: 'fc_s1', cat: 'Spring & Spring Boot', q: 'Difference between @Controller and @RestController?', a: '@Controller returns view names resolved into HTML pages unless @ResponseBody is added. @RestController combines @Controller + @ResponseBody, directly serializing objects to JSON/XML.' },
  { id: 'fc_s2', cat: 'Spring & Spring Boot', q: 'What is @RequestBody?', a: 'Binds the raw HTTP request payload (JSON/XML) directly to a Java object using an HttpMessageConverter like Jackson automatically.' },
  { id: 'fc_s3', cat: 'Spring & Spring Boot', q: 'Difference between @RestControllerAdvice and @ControllerAdvice?', a: '@ControllerAdvice handles global exceptions for MVC views. @RestControllerAdvice adds @ResponseBody so global error objects serialize straight to JSON/XML for REST APIs.' },
  { id: 'fc_s4', cat: 'Spring & Spring Boot', q: 'What is @ExceptionHandler?', a: 'A method-level annotation that catches specific exceptions in controllers so you return clean custom error payloads and HTTP status codes instead of raw stack traces.' },
  { id: 'fc_s5', cat: 'Spring & Spring Boot', q: 'What is MediaType & Representation Formats in REST?', a: 'MediaType (e.g., application/json, application/xml) defines MIME types in consumes/produces attributes. Representation formats are structured payload formats negotiated via Content-Type and Accept headers.' },
  { id: 'fc_s6', cat: 'Spring & Spring Boot', q: 'What is IoC Container & Dependency Injection?', a: 'Spring IoC Container manages bean creation, lifecycle, and wiring. Instead of classes creating dependencies with new, Spring injects them via Constructor, Setter, or Field (@Autowired).' },
  { id: 'fc_s7', cat: 'Spring & Spring Boot', q: 'Singleton vs Prototype Bean Scope?', a: 'Singleton (default) creates one shared bean instance per Spring container. Prototype creates a brand-new bean instance every time it is requested from the container.' },
  { id: 'fc_s8', cat: 'Spring & Spring Boot', q: 'Difference between @Primary and @Qualifier?', a: 'When multiple beans match a type, @Primary sets a default candidate globally, while @Qualifier("beanName") explicitly picks a specific bean at the injection point.' },
  { id: 'fc_s9', cat: 'Spring & Spring Boot', q: 'What does @SpringBootApplication combine?', a: 'It combines @Configuration (Java config), @EnableAutoConfiguration (auto-wires beans based on classpath dependencies), and @ComponentScan (scans packages for components).' },
  { id: 'fc_s10', cat: 'Spring & Spring Boot', q: 'HandlerMapping vs HandlerAdapter in Spring MVC?', a: 'HandlerMapping finds which controller method matches an incoming URL/HTTP method. HandlerAdapter actually invokes that matched handler and adapts its return value for DispatcherServlet.' },

  // Aptitude Shortcuts
  { id: 'fc_a1', cat: 'Aptitude Shortcuts', q: 'Sum of first n natural numbers & first n multiples of k?', a: 'First n natural numbers: n(n+1)/2 (e.g., n=50 -> 1275). First n multiples of k: k × n(n+1)/2 (e.g., 20 multiples of 5 -> 5 × 210 = 1050).' },
  { id: 'fc_a2', cat: 'Aptitude Shortcuts', q: 'Sum of first n odd numbers & first n even numbers?', a: 'First n odd numbers = n² (e.g., n=25 -> 625). First n even numbers = n(n+1) (e.g., n=20 -> 420).' },
  { id: 'fc_a3', cat: 'Aptitude Shortcuts', q: 'Sum of squares & cubes of first n natural numbers?', a: 'Squares: n(n+1)(2n+1)/6 (1²..10² = 385). Cubes: [n(n+1)/2]² (1³..10³ = 55² = 3025).' },
  { id: 'fc_a4', cat: 'Aptitude Shortcuts', q: 'General Arithmetic Progression (AP) Sum Trick?', a: '1) Count terms: n = (Last - First)/Diff + 1. 2) Sum = (n/2) × (First + Last). Example 21 to 50: n=30, Sum = 15 × 71 = 1065.' },
  { id: 'fc_a5', cat: 'Aptitude Shortcuts', q: 'Rhombus Perimeter when diagonals d1 and d2 are given?', a: 'Diagonals bisect at 90°, so side a = √((d1/2)² + (d2/2)²), and Perimeter = 4a = 2√(d1² + d2²). Example d1=12, d2=16 -> a=10, P=40.' },
  { id: 'fc_a6', cat: 'Aptitude Shortcuts', q: 'Average of first n natural numbers & multiples of k?', a: 'Average of 1 to n = (n + 1)/2 (1 to 50 -> 25.5). Average of first n multiples of k = k(n + 1)/2 (20 multiples of 5 -> 52.5).' }
];

window.JARVIS_CODING_BANK = [
  // Level 1: Java Basics & Control Flow
  { id: 'c1_1', level: 1, topic: 'Basics', title: 'Check even/odd & positive/negative/zero' },
  { id: 'c1_2', level: 1, topic: 'Basics', title: 'Find largest of three numbers & swap two numbers without 3rd variable' },
  { id: 'c1_3', level: 1, topic: 'Basics', title: 'Sum of first 50 natural numbers & multiplication table' },
  { id: 'c1_4', level: 1, topic: 'Basics', title: 'Calculate factorial of a number & check leap year' },

  // Level 2: OOP Concepts
  { id: 'c2_1', level: 2, topic: 'OOP', title: 'Student class with default, parameterized & overloaded constructors' },
  { id: 'c2_2', level: 2, topic: 'OOP', title: 'Demonstrate Method Overloading & Method Overriding' },
  { id: 'c2_3', level: 2, topic: 'OOP', title: 'Single, Multilevel & Hierarchical Inheritance programs' },
  { id: 'c2_4', level: 2, topic: 'OOP', title: 'Encapsulation (private fields + validation getters/setters)' },
  { id: 'c2_5', level: 2, topic: 'OOP', title: 'Abstraction using Abstract Class & Interface' },

  // Level 3: Numbers, Strings & Arrays
  { id: 'c3_1', level: 3, topic: 'Numbers', title: 'Prime check, all primes 1–100, Armstrong & Palindrome number' },
  { id: 'c3_2', level: 3, topic: 'Numbers', title: 'GCD, LCM, Fibonacci & Factorial using Recursion' },
  { id: 'c3_3', level: 3, topic: 'Strings', title: 'Reverse String, Palindrome check & Anagram check' },
  { id: 'c3_4', level: 3, topic: 'Strings', title: 'Character frequency, first non-repeated & remove duplicates in String' },
  { id: 'c3_5', level: 3, topic: 'Strings', title: 'Reverse each word in sentence & find longest word' },
  { id: 'c3_6', level: 3, topic: 'Arrays', title: 'Second-largest & third-largest element in an array' },
  { id: 'c3_7', level: 3, topic: 'Arrays', title: 'Move all zeros to end, rotate array & find missing number' },
  { id: 'c3_8', level: 3, topic: 'Arrays', title: 'Find pairs whose sum equals target & remove duplicates' },

  // Level 4: Collections Framework
  { id: 'c4_1', level: 4, topic: 'Collections', title: 'ArrayList CRUD, sort, reverse & remove duplicates' },
  { id: 'c4_2', level: 4, topic: 'Collections', title: 'Count character & word frequency using HashMap' },
  { id: 'c4_3', level: 4, topic: 'Collections', title: 'Sort a HashMap by keys and by values' },
  { id: 'c4_4', level: 4, topic: 'Collections', title: 'Find common elements between two ArrayLists & duplicates via HashSet' },
  { id: 'c4_5', level: 4, topic: 'Collections', title: 'Iterate HashMap using entrySet() & custom Comparable/Comparator' },

  // Level 5: Java 8, Lambda & Stream API
  { id: 'c5_1', level: 5, topic: 'Java 8', title: 'Functional Interface & Lambda for arithmetic + sorting List' },
  { id: 'c5_2', level: 5, topic: 'Streams', title: 'Filter even/odd numbers, sum, average, min & max via Streams' },
  { id: 'c5_3', level: 5, topic: 'Streams', title: 'Find second-highest & second-lowest number in List using Streams' },
  { id: 'c5_4', level: 5, topic: 'Streams', title: 'Group words by length & find duplicate elements using Streams' },
  { id: 'c5_5', level: 5, topic: 'Streams', title: 'Optional orElse() vs orElseGet() & uppercase/square mapping' },

  // Level 6: Exception Handling & Advanced Java
  { id: 'c6_1', level: 6, topic: 'Exceptions', title: 'Handle Arithmetic, ArrayIndexOutOfBounds & NullPointer exceptions' },
  { id: 'c6_2', level: 6, topic: 'Exceptions', title: 'Multiple catch blocks, finally block & try-with-resources' },
  { id: 'c6_3', level: 6, topic: 'Exceptions', title: 'Custom Exception for InvalidAgeException & InsufficientBalanceException' },
  { id: 'c6_4', level: 6, topic: 'Exceptions', title: 'Demonstrate throw, throws & exception propagation across methods' },

  // Level 7: Advanced Logical & Coding Problems
  { id: 'c7_1', level: 7, topic: 'Advanced', title: 'Two Sum using HashMap & Missing Number without sorting' },
  { id: 'c7_2', level: 7, topic: 'Advanced', title: 'Longest Substring Without Repeating Characters (Sliding Window)' },
  { id: 'c7_3', level: 7, topic: 'Advanced', title: 'Check if two Strings are rotations of each other' },
  { id: 'c7_4', level: 7, topic: 'Advanced', title: 'Majority Element (Boyer-Moore) & Maximum Subarray Sum (Kadane)' },
  { id: 'c7_5', level: 7, topic: 'Advanced', title: 'Group Employees by department & highest-paid Employee via Streams' },
  { id: 'c7_6', level: 7, topic: 'Advanced', title: 'Implement Binary Search, Bubble, Selection & Insertion Sort' }
];

window.JARVIS_LEVEL_NAMES = {
  1: 'Level 1 • Java Basics',
  2: 'Level 2 • OOP Concepts',
  3: 'Level 3 • Numbers, Strings & Arrays',
  4: 'Level 4 • Collections Framework',
  5: 'Level 5 • Java 8 & Stream API',
  6: 'Level 6 • Exception Handling',
  7: 'Level 7 • Advanced Logical'
};
