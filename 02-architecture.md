# 02 -- Architecture Decisions: BU EASYPAY

**Course:** BU-SEN 209, Backend Engineering **Assignment:** Week 5,
Architecture **Submission:** Member Two **Status:** Proposed (for team
review) **Related files:** `docs/01-architecture.md` (Member One:
layers, components, backend technology) and the PRD

## 1. Scope of this document

`01-architecture.md` describes the three layers, the eight backend
components and the backend technologies. This document records the
decisions the assignment leaves to Member Two:

1.  The **shape of the system**, and why.
2.  The **database** and the **hosting plan**.
3.  What we **buy** and what we **build**.

Each decision is tied to the PRD and recorded as an Architecture
Decision Record (ADR) in Section 6, with alternatives, a cost and a
review trigger.

### PRD inputs that drive these decisions

  -----------------------------------------------------------------------
  PRD input                           What it drives
  ----------------------------------- -----------------------------------
  Team of two, requirements still     Keep the system simple to build,
  being validated by research         change and deploy

  MVP: accounts, shop registration,   A single database holding related
  shop search, shop profile, payment, data, and a separate payment module
  transaction status and history,     
  dashboards                          

  Confirmed team decision: students   Payment handled by a provider, with
  can initiate payments in the MVP;   settlement to merchant bank
  merchants receive funds by bank     accounts
  transfer                            

  Survey: bank details copied from    Verified merchant details and
  paper, receipts that may be fake    provider-confirmed payment status

  Non-functional requirements:        Database, hosting and security
  security, performance, usability,   choices below
  reliability, scalability            

  Open questions (fees, banks,        Recorded as dependencies in Section
  reversals, fraud)                   7
  -----------------------------------------------------------------------

------------------------------------------------------------------------

## 2. Decision 1: The shape of the system

**Decision: a modular monolith.** One backend application, deployed as
one unit, divided into clear modules that match the eight components in
`01-architecture.md`.

### Options considered

               Monolith       **Modular monolith**   Microservices
  ------------ -------------- ---------------------- ---------------
  Deployment   One unit       **One unit**           Many services
  Team size    Small          **Small to medium**    Several teams
  Complexity   Low            **Medium**             High
  Scaling      Whole app      **Whole app**          Per service
  Best when    Starting out   **Growth expected**    Proven need

### Reason for the decision

1.  **Team size.** Two people cannot reasonably build, deploy and
    monitor eight separate services.
2.  **Changing requirements.** The PRD says research may change what the
    first version must solve. Modules inside one application are cheap
    to change. Service boundaries across a network are not.
3.  **One shared body of data.** Users, shops, transactions and reports
    are closely related, and a payment must update its transaction
    record safely. One database inside one application keeps that
    simple.
4.  **Payment risk is contained, not split off.** Payments is the
    riskiest module, so it is built as its own module with its own
    interface to the payment provider. It can be tested, disabled or
    replaced without touching Shop Discovery.
5.  **Room to grow.** If one module later needs to scale alone, a
    well-bounded module can become a service.

### What it looks like

``` mermaid
flowchart TB
    subgraph Users["Users"]
        ST["Student"]
        MR["Merchant"]
        AD["Administrator"]
    end

    subgraph Pres["Presentation layer"]
        WEB["Web client<br/>Student interface, merchant dashboard, admin interface"]
    end

    subgraph App["Application layer: one backend, deployed as one unit"]
        API["REST API"]
        M1["Authentication"]
        M2["User management"]
        M3["Merchant and shops"]
        M4["Shop search"]
        M5["Payments"]
        M6["Transactions"]
        M7["Notifications"]
        M8["Administration"]
        API --- M1
        API --- M2
        API --- M3
        API --- M4
        API --- M5
        API --- M6
        API --- M7
        API --- M8
    end

    subgraph Data["Data layer"]
        DB[("MySQL database")]
        IMG["Object storage<br/>Shop images"]
    end

    subgraph Ext["External services"]
        PSP["Payment provider"]
        MSG["Email and SMS service"]
    end

    ST --> WEB
    MR --> WEB
    AD --> WEB
    WEB -->|"HTTPS + JSON, trust boundary"| API
    API -->|"SQL"| DB
    API --> IMG
    M5 -->|"create and verify payment"| PSP
    PSP -->|"authenticated webhook"| M5
    M7 --> MSG
```

**Trust boundary.** The client never connects to the database, never
holds provider secret keys, and never decides that a payment succeeded.
Only the backend, after verifying with the provider, changes a
transaction to successful.

**Module rule.** Modules talk to each other through defined functions,
not by reading each other's tables directly. This is what keeps a
modular monolith from turning into a tangle.

### What we give up

The whole application scales as one block, and the team must keep module
boundaries by discipline. We accept both for the MVP.

### When we would revisit

Search or Payments needs to scale on its own, several teams need to
release separately, or modules start breaking each other. See
**ADR-001**.

------------------------------------------------------------------------

## 3. Decision 2: The database

**Decision: MySQL, as a managed service, accessed only through the
backend's data-access layer.**

### Reason for the decision

1.  **The data is relational.** Users own shops, shops receive
    transactions, transactions have payment events and reports. A
    relational database models this directly with foreign keys.
2.  **Money needs transactions and constraints.** A payment status
    update and its audit record must succeed or fail together. A
    `UNIQUE` constraint on the transaction reference helps prevent the
    same payment being processed twice.
3.  **Search needs are modest.** The MVP searches shops by name and
    category. Indexed lookups and MySQL full-text indexes are sufficient
    for a campus-sized directory.
4.  **Team fit and ecosystem.** MySQL is widely documented, widely
    supported by hosts, and already familiar to the team.
5.  **Database stays replaceable.** Because the backend reaches it only
    through a data-access layer, the database can be changed later at a
    manageable cost.

### Alternatives

  -----------------------------------------------------------------------
  Option                              Why not (for the MVP)
  ----------------------------------- -----------------------------------
  PostgreSQL                          Strong choice with richer search
                                      features, but offers no
                                      requirement-driven advantage for
                                      this MVP and adds a new tool to
                                      learn

  MongoDB or other document stores    Weaker fit for related data and
                                      transactional money records

  Spreadsheet or file storage         No integrity, concurrency or
                                      security guarantees
  -----------------------------------------------------------------------

### What it costs us

Someone must host and back it up (we use a managed service for this). We
write schema migrations. Full-text search is less capable than a
dedicated search engine, which we accept for now.

### Data rules for the design

-   Store money as **BIGINT integers in kobo**, never as decimals or
    floating point. This provides a larger safe range for monetary
    values.
-   Every transaction has a **unique internal reference** and, when
    available, a provider-generated reference. Enforce uniqueness on
    provider event IDs and make status changes idempotent so duplicate
    webhooks cannot apply the same event twice.
-   Passwords are stored only as secure hashes. We never store bank
    PINs, online banking passwords or full payment credentials.
-   Store the **provider's reference** for a merchant rather than full
    bank details. Keep only limited account-identifying information (for
    example the last four digits) where operationally necessary, and
    protect it.
-   Keep a **payment events log** for audit and disputes. Store the
    provider event ID, event type, transaction link and a minimal
    payload summary; enforce uniqueness on provider event IDs, restrict
    access and define a retention period.
-   One merchant can own **many shops**, through an `owner_id` on each
    shop. Merchant-role authorization is enforced when creating or
    managing shops.
-   Include a `fee_kobo` field now so the fee decision (a PRD open
    question) does not force a schema change later.
-   Use `utf8mb4` character encoding for all text.

### High-level data model

``` mermaid
erDiagram
    USERS ||--o{ TRANSACTIONS : "pays"
    USERS ||--o{ SHOPS : "owns"
    SHOPS ||--o{ TRANSACTIONS : "receives"
    CATEGORIES ||--o{ SHOPS : "groups"
    TRANSACTIONS ||--o{ PAYMENT_EVENTS : "logs"
    TRANSACTIONS ||--o{ REPORTS : "may have"

    USERS {
        int id PK
        string full_name
        string email
        string phone
        string password_hash
        string role "student, merchant, admin"
        string status
    }
    SHOPS {
        int id PK
        int owner_id FK
        int category_id FK
        string name
        string description
        string location_note
        string verification_status "pending, verified, rejected, suspended"
        string provider_reference
        string account_last4
    }
    CATEGORIES {
        int id PK
        string name
    }
    TRANSACTIONS {
        int id PK
        string reference "unique; BU EASYPAY internal reference"
        string provider_reference "provider-generated reference; unique when present"
        int student_id FK
        int shop_id FK
        bigint amount_kobo
        bigint fee_kobo
        string status "pending, success, failed, flagged, reversed"
        datetime created_at
    }
    PAYMENT_EVENTS {
        int id PK
        int transaction_id FK
        string provider_event_id "unique; prevents duplicate event processing"
        string event_type
        string payload_summary
        datetime received_at
    }
    REPORTS {
        int id PK
        int transaction_id FK
        int reporter_id FK
        string reason
        string status
    }
```

See **ADR-002**.

------------------------------------------------------------------------

## 4. Decision 3: Hosting plan

**Decision: use a Platform as a Service (PaaS) provider for the backend,
a managed MySQL database, and static hosting for the web client.** The
exact providers will be selected after comparing cost, service
availability, region options, backup support and webhook requirements.

### Options considered

  -----------------------------------------------------------------------
                    Managed platform  Virtual server    Serverless
  ----------------- ----------------- ----------------- -----------------
  Who runs it       The provider      We do             The provider

  Setup effort      Minutes: connect  Hours: install,   Moderate: split
                    GitHub            secure, patch     into functions

  Scaling           Pick a bigger     Add machines      Automatic, with
                    plan              ourselves         limits

  Cost pattern      Fixed monthly     Fixed monthly     Pay per request
                    plan              machine           

  Watch out for     Free plans may    Security patches  Cold starts, time
                    sleep             are ours          limits

  **BU EASYPAY**    **Best fit**      Too much upkeep   Awkward for a
                                      for a payment     long-running app
                                      system            that receives
                                                        webhooks
  -----------------------------------------------------------------------

### Reason for the decision

1.  **Webhooks need an always-on public HTTPS address.** The payment
    provider sends results to our server. A laptop that is switched off
    cannot receive them.
2.  **Less to run.** A team of two should spend its time on features,
    not on patching servers.
3.  **Built-in basics.** HTTPS, logs, and deploy-on-push come with a
    managed platform.

### Proposed hosting arrangement

The hosting approach is a deployment decision, not a claim that a
provider or paid plan has already been purchased. The team will compare
suitable providers and select services that support a persistent public
HTTPS backend, managed MySQL, automated backups, environment-based
secrets and deployment from GitHub. A region close to Nigeria will be
preferred where practical, but reliability, provider support and total
cost will also be considered.

### From laptop to live

1.  **Push to GitHub.** The code lives in a repository.
2.  **Platform builds it.** It installs dependencies and starts the
    backend. The web client is built and served as a static site.
3.  **Attach MySQL.** The database connection and provider keys are
    supplied as environment variables.
4.  **Live on HTTPS.** The public URL is registered with the payment
    provider as the webhook address.

### Environments and configuration

Secrets are never committed to Git. The repository includes a
`.env.example` listing every variable with no real values.

  -----------------------------------------------------------------------
  Variable                            Purpose
  ----------------------------------- -----------------------------------
  `DATABASE_URL`                      Connection to the MySQL database

  `SECRET_KEY` / `JWT_SECRET`         Signing keys for sessions or tokens

  `PAYMENT_SECRET_KEY`                Provider API key (server side only)

  `PAYMENT_WEBHOOK_SECRET`            Used to authenticate provider
                                      notifications

  `PAYMENTS_ENABLED`                  Operational switch for testing or
                                      temporarily disabling the payment
                                      integration

  `CLIENT_ORIGIN`                     The web client address allowed by
                                      CORS
  -----------------------------------------------------------------------

`PAYMENTS_ENABLED` is an operational control. It does **not** remove
payment from the agreed MVP scope.

### Operational requirements

-   Choose a **region close to Nigeria** if the provider offers one.
-   Enable **automated database backups** and test a restore once before
    launch.
-   A free plan that goes to sleep can delay webhook handling, so a
    **paid plan is likely needed for the payment service**. Check each
    provider's current limits and prices before depending on them.
-   Provider selection (platform, database, region, budget) is still
    open; see Section 7.

### When we would move

Costs grow faster than usage, we need control of the machine, or one
module must scale on its own. See **ADR-003**.

------------------------------------------------------------------------

## 5. Decision 4: Build vs Buy

Four questions decide each item. Is it our core product? Build it. Is it
risky to get wrong, like security or money? Buy it. Can a provider do it
better and cheaper? Buy it. Is it hard to leave later? Wrap it in our
own layer.

  -----------------------------------------------------------------------
  Capability              Decision                Why
  ----------------------- ----------------------- -----------------------
  Payment processing      **Buy:** licensed       Money and bank data are
                          payment provider        risky. The provider
                                                  carries the security
                                                  and compliance burden

  Merchant bank-account   **Buy, if the provider  Avoids building a
  verification            supports it**           sensitive process.
                                                  Confirm capability and
                                                  rules first

  Email and SMS           **Buy:** notification   Delivery is a
  notifications           service                 specialised problem

  Image storage           **Buy:** cloud object   Safer and cheaper than
                          storage                 storing files on our
                                                  own server

  Hosting and MySQL       **Buy:** managed        Less to run for a team
                          platform                of two

  Authentication          **Build thin, on proven Simple
                          libraries**             email-and-password
                                                  login for the MVP.
                                                  Wrapped in our own
                                                  middleware so a hosted
                                                  service can replace it

  Shop directory and      **Build**               This is what makes the
  search                                          product different

  Transactions, history   **Build**               These are our product
  and admin review                                rules and our own data
  -----------------------------------------------------------------------

**Summary:** build what makes BU EASYPAY different (the shop directory,
transaction records, admin rules). Buy what is common and risky
(payments, delivery of messages, storage, hosting).

------------------------------------------------------------------------

## 6. Architecture Decision Records

### ADR-001: Use a modular monolith

-   **Status:** Proposed
-   **Context:** Team of two, requirements still being validated,
    closely related data, eight components.
-   **Decision:** One backend application with eight modules matching
    `01-architecture.md`. Modules interact through defined functions
    only.
-   **Alternatives:** A plain monolith; microservices.
-   **Consequences:** Simple to deploy and debug. Module boundaries must
    be kept by discipline. The application scales as one unit.
-   **Review trigger:** Search or Payments must scale alone, several
    teams release separately, or modules begin breaking each other.

### ADR-002: Use MySQL as the database

-   **Status:** Proposed
-   **Context:** Relational data (users, shops, transactions, reports);
    money requires transactions and exact amounts; modest search needs;
    familiar to the team.
-   **Decision:** Managed MySQL, accessed only through the backend's
    data-access layer, with schema changes made through migrations.
-   **Alternatives:** PostgreSQL; MongoDB.
-   **Consequences:** Joins, transactions and constraints keep payment
    data correct. Full-text indexes cover name search. We write
    migrations and manage connections. Search is less powerful than
    PostgreSQL or a search engine.
-   **Review trigger:** Search outgrows MySQL full-text, or managed
    MySQL cost or limits become a problem.

### ADR-003: Host on a managed platform

-   **Status:** Proposed
-   **Context:** Small team; payment webhooks need an always-on public
    HTTPS address; limited time for server maintenance.
-   **Decision:** Backend and managed MySQL on a managed platform; web
    client as a static site; secrets in environment variables.
-   **Alternatives:** Virtual server; serverless.
-   **Consequences:** Fast deploys, built-in HTTPS and logs. Free plans
    may sleep, so a paid plan is likely required for payments. Some
    dependence on the platform's features.
-   **Review trigger:** Costs grow faster than usage, we need
    machine-level control, or one module must scale on its own.

### ADR-004: Buy payment processing from a licensed provider

-   **Status:** Proposed. Payment is confirmed as part of the MVP; the
    provider is not yet selected.
-   **Context:** Students must be able to initiate payments, and
    merchants receive funds by bank transfer. Handling bank or card data
    directly is high risk.
-   **Decision:** Integrate one suitable licensed provider through our
    own `PaymentProvider` interface. Students pay through the provider's
    hosted checkout or supported interface. A payment is marked
    successful only after an authenticated provider notification and
    server-side verification of status and amount.
-   **Alternatives:** Manual bank transfer with receipt checking (the
    current problem); collecting bank details and charging ourselves
    (unacceptable risk); a wallet where BU EASYPAY holds funds
    (regulatory burden).
-   **Consequences:** We never hold funds or store card or banking
    credentials. We depend on the provider's uptime, fees and onboarding
    rules, which may include requirements for a registered business. The
    interface allows the provider to be replaced.
-   **Review trigger:** No suitable provider can onboard campus
    merchants and settle funds to their bank accounts, or fees and
    requirements make the agreed flow impractical. In that case, raise
    it with the team rather than silently dropping payments.

------------------------------------------------------------------------

### ADR-005: Build core product features and buy supporting services

-   **Status:** Proposed
-   **Context:** BU EASYPAY needs distinctive campus shop discovery,
    transaction management and administration features, alongside
    specialised services such as payment processing, messaging, image
    storage and hosting. The team has two members and must limit
    implementation time and avoid taking on unnecessary security and
    infrastructure risks.
-   **Decision:** Build the application-specific features and business
    rules internally. Buy or use established third-party services for
    payment processing, merchant account verification where supported,
    email/SMS delivery, object storage, application hosting and managed
    MySQL. Integrate external services through clear interfaces so
    providers can be replaced without rewriting core business logic.
-   **Alternatives:** Build every capability internally; outsource the
    entire application; or use third-party products for all core product
    functionality.
-   **Consequences:** The team can focus on the features that
    differentiate BU EASYPAY and reduce the burden of operating
    sensitive infrastructure. The trade-offs are provider fees, service
    dependencies, onboarding requirements and the need to protect
    integration credentials.
-   **Review trigger:** Provider costs become disproportionate, service
    availability or capabilities no longer meet requirements, a provider
    cannot support the agreed merchant settlement flow, or a core
    capability requires greater internal control.

## 7. Dependencies and items to confirm

  -----------------------------------------------------------------------
  Item                    Current assumption      To confirm
  ----------------------- ----------------------- -----------------------
  Backend language and    `01-architecture.md`    Team to agree one
  framework               proposes JavaScript,    stack. The decisions in
                          Node.js and Express     this document (modular
                                                  monolith, MySQL,
                                                  managed hosting, build
                                                  vs buy) hold for either
                                                  choice; only the
                                                  examples in Section 4
                                                  and the data-access
                                                  layer wording depend on
                                                  it

  Payment provider        One licensed provider,  Merchant onboarding,
                          not yet chosen          bank-transfer
                                                  settlement, fees,
                                                  timing, eligibility,
                                                  reversal handling

  Bank-account            The provider may offer  Availability and exact
  verification            account-name            process. Do not promise
                          verification            it to users until
                                                  confirmed

  Notifications           Email and/or SMS        Channels, costs,
                                                  provider

  Shop images             Managed object storage  Provider, upload
                                                  limits, access control,
                                                  retention

  Hosting and database    Managed platform and    Provider, region,
                          managed MySQL           backup policy,
                                                  availability target,
                                                  budget

  Fees                    Open PRD questions on   Business decision; the
                          registration and        design supports either
                          transaction fees        through `fee_kobo`

  Failed and reversed     `failed`, `flagged` and Refund and reversal
  payments                `reversed` statuses     policy with the
                          exist                   provider
  -----------------------------------------------------------------------

## 8. Final check

-   Every decision traces to a PRD requirement or finding.
-   Every ADR states status, context, decision, alternatives,
    consequences and a review trigger.
-   Diagrams render in the GitHub Markdown viewer.
-   `01-architecture.md` and this file agree on the backend stack and on
    the component list.
-   The team has reviewed and approved the proposed hosting approach and
    has not represented an unselected provider as already purchased.
-   The payment provider's merchant onboarding, settlement, verification
    and webhook capabilities have been confirmed before they are
    promised as implemented features.
