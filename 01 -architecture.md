# BU EasyPay – Backend Architecture

**Course:** BU-SEN 209 – Backend Engineering  
**Assignment:** Week 5 – Architectural Layer  
**Submission:** Member One  

## 1.0 Introduction

BU EasyPay is a proposed campus shop discovery and digital payment platform. It is intended to help students find participating shops around their campus, view useful shop information, and make payments to registered merchants using supported bank payment methods. Shop owners will be able to register their businesses and manage their shop information, while administrators will review and verify merchant listings.

This document covers the responsibilities assigned to Member One: identifying the architectural layers and development step, describing the backend components, and explaining the proposed backend technologies. Decisions about the overall system shape, database and hosting, and what to buy or build are left to Member Two, as required by the assignment.

## 2.0 Architectural Layers and Development Step

BU EasyPay will be described using a **three-layer architecture**. The layers separate the user interface, the application logic, and the storage of information. This separation makes the responsibilities of each part clearer and makes the system easier to develop, test, and maintain.

### 1. Presentation Layer

The presentation layer is the part users interact with. It includes the student interface, merchant dashboard, and administrative interface.

Its responsibilities include:

- Allowing students and merchants to register and log in.
- Allowing students to search for shops by name.
- Displaying shop profiles and their available information.
- Showing payment details and transaction status.
- Allowing merchants to manage their shop information and view incoming transaction records.
- Allowing administrators to review merchant applications and manage listings.

The presentation layer sends requests to the backend and displays the responses. It should not directly access the database or make payment-success decisions.

### 2. Application / Business Logic Layer

The application layer is the main backend layer. It receives requests from the presentation layer, checks them, applies BU EasyPay's rules, and coordinates with the data layer and any authorized payment service provider.

Its responsibilities include:

- Checking user identity and permissions.
- Managing student, merchant, and administrator actions.
- Validating shop registration and shop updates.
- Processing shop-search requests.
- Creating and managing payment requests through an authorized payment provider.
- Verifying payment results before changing a transaction's status.
- Managing transaction history and notification events.
- Applying rules to prevent unauthorized actions and duplicate transaction processing.

This layer is important because sensitive business rules must be enforced on the server, not trusted to the user's device.

### 3. Data Layer

The data layer is responsible for storing and retrieving the information required by BU EasyPay. It is accessed by the application layer rather than directly by the user interface.

The information may include:

- User account details and roles.
- Merchant and shop profile information.
- Shop categories and locations.
- Merchant verification status.
- Transaction references, amounts, dates, and statuses.
- Notification records and relevant activity logs.

Passwords must be stored as secure password hashes. BU EasyPay must not store users' bank PINs, online banking passwords, or full payment credentials. Payment-related information should be handled through an authorized payment provider.

### 4. Architectural Development Step

The work in this document belongs to the **software architecture and design step**, which follows requirements analysis and precedes detailed implementation.

At this step, our team uses the requirements in the PRD to decide how responsibilities should be separated, what backend components are needed, and which technologies can support those components. The architecture should be reviewed against the PRD before implementation begins.

## 3.0 Backend Components

The following backend components are proposed to support CampusPay's requirements.

### 1. Authentication and Authorization Component

This component handles registration, login, logout, and access control. It identifies whether a user is a student, merchant, or administrator and checks whether that user is allowed to perform a requested action.

### 2. User Management Component

This component manages user account information and permitted account updates. It supports the different user roles and helps keep account information organized.

### 3. Merchant and Shop Management Component

This component handles shop registration and shop profile updates. It manages details such as the business name, category, location, contact information, and verification status. Merchant-submitted listings can be reviewed before they become publicly visible.

### 4. Shop Search Component

This component allows students to search for participating shops by business name or category and, where supported by the available listing information, filter results by location. It returns relevant shop profiles and provides an appropriate response when no matching shop is found.

### 5. Payment Component

This component coordinates payment requests between BU EasyPay and an authorized payment service provider. It checks that the user is permitted to make the request, confirms the selected merchant and amount, and records the provider's reference.

BU EasyPay must not treat a payment as successful merely because the user returns to the app or the payment request was sent. The backend must verify the provider's confirmation using the provider's approved server-side method before updating the transaction status. Bank PINs and online banking passwords must never be collected or stored by BU EasyPay.

### 6. Transaction Management Component

This component records and retrieves transaction information for students and merchants. It manages details such as the transaction reference, amount, date, merchant, and status. It should also help prevent the same payment request from being processed more than once.

### 7. Notification Component

This component manages notifications for important events, including successful or failed payments, incoming merchant payments, merchant registration decisions, and relevant account updates. Notifications should reflect verified system events.

### 8. Administration and Verification Component

This component supports administrators in reviewing merchant applications, approving or rejecting listings, updating listing status, and handling reports about incorrect shop information or transaction problems.

## 4.0 Technology Selection and Justification

The following technologies are proposed for the backend implementation. They are choices for the backend responsibilities covered by Member One; the team should confirm them against its skills and project requirements before development.

| Technology | Intended use | Reason for selection |
|---|---|---|
| JavaScript | Backend programming language | It is widely used for web development and can be used across the frontend and backend, reducing the number of languages the team needs to learn. |
| Node.js | Backend runtime environment | It allows JavaScript to run on the server and is suitable for building web APIs that handle many requests involving network and data operations. |
| Express.js | Backend web framework | It provides a straightforward way to define API routes, handle requests and responses, and organize backend middleware. |
| REST API | Communication approach between the interface and backend | It provides clear endpoints for actions such as registration, shop search, shop management, and transaction history. |
| Git and GitHub | Source-code version control and collaboration | They allow team members to track changes, work on separate branches, and submit their assigned files through their own branches. |

### 1. Why JavaScript and Node.js?

JavaScript and Node.js are proposed because BU EasyPay is a web-based platform and the team can use JavaScript for server-side development. Node.js supports asynchronous input/output operations, which are useful when the backend communicates with a database or an external payment provider. It also has a broad ecosystem of packages that can support common backend tasks.

### 2. Why Express.js?

Express.js is proposed because it makes it easier to create and organize backend API endpoints. For example, the backend can provide endpoints for user registration, shop search, merchant shop updates, payment requests, and transaction history. Express middleware can also be used for request validation, authentication, and error handling.

### 3. Why REST APIs?

REST-style APIs provide a structured way for the presentation layer to communicate with the backend. Each endpoint can represent a resource or action, and the backend can return data and status information in a consistent format, commonly JSON.

### 4. Technology and Security Considerations

The selected technologies do not automatically make the platform secure. The implementation must also:

- Hash passwords using a suitable password-hashing method.
- Validate incoming data on the server.
- Enforce authentication and role-based authorization.
- Use secure connections for communication.
- Keep secret keys and provider credentials out of source code.
- Verify payment-provider notifications and transaction status on the server.
- Avoid storing bank PINs, online banking passwords, or full payment credentials.
- Handle errors without exposing sensitive information.

## 5.0 Conclusion

BU EasyPay's proposed three-layer architecture separates the user interface, backend business logic, and data responsibilities. The backend components cover account access, user management, shop registration and search, payment coordination, transaction records, notifications, and administration.

JavaScript, Node.js, Express.js, REST APIs, and Git/GitHub are proposed because they provide a practical foundation for developing and collaborating on a web-based backend. These choices should be checked against the team's final requirements and reviewed before implementation. Database and hosting decisions, the overall system-shape decision, and buy-versus-build decisions are intentionally left to Member Two.

---
