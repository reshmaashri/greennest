import type { Metadata } from "next";
import { Leaf, ExternalLink } from "lucide-react";

export const metadata: Metadata = {
  title: "GreenNest Project Report",
  description: "Detailed internship project report for the GreenNest full-stack marketplace.",
};

const sections = [
  {
    title: "1. Project Overview",
    content: [
      "GreenNest is a responsive full-stack marketplace that connects customers with local plant nurseries and verified gardeners. The project combines an e-commerce experience with a service-booking workflow in a single application.",
      "The project was developed as an internship completion implementation to demonstrate frontend development, backend API design, database modeling, authentication, role-based access, deployment, and end-to-end application testing.",
    ],
  },
  {
    title: "2. Objectives",
    content: [
      "Provide customers with a searchable plant and gardening supplies catalog.",
      "Allow users to view product details and maintain a shopping cart.",
      "Support secure registration, login, profiles, and role-based dashboards.",
      "Enable customers to discover gardeners and request service visits.",
      "Provide vendors and administrators with operational management screens.",
      "Deliver a deployable, responsive application using modern web technologies.",
    ],
  },
  {
    title: "3. Technology Stack",
    content: [
      "Frontend: Next.js 16, React 19, TypeScript, Tailwind CSS, and Lucide icons.",
      "Backend: Next.js App Router API routes with server-side request handling.",
      "Database: Neon PostgreSQL in production and SQLite for local development.",
      "ORM: Prisma 6 for schema definitions, migrations, seeding, and database access.",
      "Authentication: HTTP-only JWT session cookies created with jose and bcrypt password hashing.",
      "Deployment: Vercel production hosting with an automated PostgreSQL build and migration workflow.",
    ],
  },
  {
    title: "4. System Architecture",
    content: [
      "The application follows a full-stack Next.js architecture. React components provide the user interface, while App Router API routes implement business operations and protect restricted actions.",
      "Prisma acts as the data-access layer between API routes and the PostgreSQL database. The browser stores cart information locally, while orders, bookings, user profiles, products, gardeners, and reviews remain server-side database records.",
      "JWT sessions are stored in HTTP-only cookies to reduce exposure to client-side scripts. Protected APIs verify the session and role before returning or changing data.",
    ],
  },
  {
    title: "5. Core Features",
    content: [
      "Customer-facing catalog with category filters and product search.",
      "Product detail pages with care guides, pricing, stock status, and images.",
      "Gardener listings with ratings, specialties, locations, rates, and availability.",
      "Gardener profile pages and booking request workflow.",
      "Persistent shopping cart, quantity controls, delivery/pickup selection, and checkout.",
      "Customer order and booking history with status tracking.",
      "Editable customer profile, address, city, and notification preferences.",
      "Vendor dashboard and product or nursery management operations.",
      "Admin dashboard for key metrics and vendor verification operations.",
      "Responsive navigation and layouts for desktop and mobile devices.",
    ],
  },
  {
    title: "6. Database Design",
    content: [
      "The Prisma schema includes users, nurseries, gardeners, products, orders, order items, service bookings, and reviews.",
      "Role and status enums represent customer, vendor, and administrator identities and workflow states.",
      "Relationships enforce ownership and lifecycle constraints. For example, nurseries belong to vendor users, products belong to nurseries, and order items belong to orders and products.",
      "Separate schemas support SQLite locally and PostgreSQL in production, allowing the project to use a lightweight local database without changing application logic.",
    ],
  },
  {
    title: "7. Authentication and Authorization",
    content: [
      "Registration validates names, email addresses, password lengths, and allowed roles.",
      "Passwords are hashed using bcrypt and are never stored in plain text.",
      "Login creates a signed seven-day JWT session stored in an HTTP-only, same-site cookie.",
      "Customer, vendor, and administrator API operations use role checks to prevent unauthorized access.",
      "Production credentials are provided through environment variables and are not committed to the repository.",
    ],
  },
  {
    title: "8. Development Process",
    content: [
      "The project began with interface and data-model planning. Seed records were created for customers, vendors, gardeners, products, and reviews.",
      "The frontend was implemented as reusable React views controlled by route-specific application modes.",
      "API routes were added to connect the interface to Prisma, including authentication, catalog, booking, order, vendor, and admin operations.",
      "Local SQLite was used for development. A separate PostgreSQL schema was maintained for Vercel deployment.",
      "The application was validated with a production build and ESLint checks before deployment.",
    ],
  },
  {
    title: "9. Testing and Verification",
    content: [
      "The production build compiled successfully and generated all static and dynamic routes.",
      "ESLint completed without reported errors.",
      "Public product and gardener API endpoints were verified on the deployed environment.",
      "The production database was migrated and seeded successfully with demo catalog and gardener records.",
      "Browser verification confirmed that products and gardener profiles render on the public homepage.",
      "Protected routes redirect unauthenticated users to the authentication page.",
    ],
  },
  {
    title: "10. Challenges and Solutions",
    content: [
      "Challenge: Supporting both local and hosted database environments. Solution: Separate SQLite and PostgreSQL Prisma schemas with environment-specific build commands.",
      "Challenge: Protecting role-specific operations. Solution: JWT cookie sessions combined with server-side role validation.",
      "Challenge: Keeping cart state responsive. Solution: Browser local storage synchronized through a custom cart change event.",
      "Challenge: Moving from local development to production. Solution: Neon PostgreSQL provisioning, Prisma migrations, production seeding, and Vercel environment variables.",
      "Challenge: Preventing accidental exposure of demo credentials. Solution: Demo accounts remain available locally and production seeding uses inaccessible generated credentials.",
    ],
  },
  {
    title: "11. Future Improvements",
    content: [
      "Integrate a real payment gateway for secure payment processing.",
      "Add email and push notifications for order and booking updates.",
      "Add vendor inventory management and complete product CRUD interfaces.",
      "Add image uploads and moderation workflows.",
      "Implement reviews and ratings after completed bookings.",
      "Add automated test suites covering API authorization and checkout behavior.",
      "Improve search with location and availability filters.",
      "Add payment invoices and downloadable receipts.",
    ],
  },
];

export default function ReportPage() {
  return (
    <main className="mx-auto min-h-screen max-w-5xl px-5 py-10 md:px-8 md:py-14">
      <article className="rounded-[28px] border border-outline-variant bg-white p-6 shadow-sm md:p-10 print:border-0 print:p-0 print:shadow-none">
        <header className="border-b border-outline-variant pb-8">
          <div className="flex items-center gap-3 text-primary">
            <span className="grid size-11 place-items-center rounded-full bg-primary text-white">
              <Leaf size={22} />
            </span>
            <span className="font-display text-2xl font-bold">GreenNest</span>
          </div>
          <p className="mt-8 text-sm font-semibold uppercase tracking-[0.16em] text-accent">
            Internship Completion Project Report
          </p>
          <h1 className="mt-2 font-display text-4xl font-bold leading-tight text-on-surface md:text-5xl">
            Detailed Project Report
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-7 text-on-surface-variant">
            GreenNest — a full-stack plant marketplace and local gardener booking platform.
          </p>
          <div className="mt-7 flex flex-wrap gap-3 print:hidden">
            <a className="btn-primary flex items-center gap-2" href="/" target="_blank" rel="noreferrer">
              Live Project
            </a>
            <a
              className="btn-secondary flex items-center gap-2"
              href="https://github.com/reshmaashri/greennest"
              target="_blank"
              rel="noreferrer"
            >
              GitHub Repository
            </a>
          </div>
        </header>

        <section className="mt-8 grid gap-4 rounded-2xl bg-surface-low p-5 sm:grid-cols-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-secondary">Project type</p>
            <p className="mt-1 font-semibold">Full-Stack Web Application</p>
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-secondary">Framework</p>
            <p className="mt-1 font-semibold">Next.js + React + Prisma</p>
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-secondary">Deployment</p>
            <p className="mt-1 font-semibold">Vercel + Neon PostgreSQL</p>
          </div>
        </section>

        <div className="mt-8 space-y-8">
          {sections.map((section) => (
            <section key={section.title}>
              <h2 className="font-display text-2xl font-bold text-primary">{section.title}</h2>
              <div className="mt-3 space-y-3 text-[15px] leading-7 text-on-surface-variant">
                {section.content.map((paragraph) => (
                  <p key={paragraph}>{paragraph}</p>
                ))}
              </div>
            </section>
          ))}
        </div>

        <section className="mt-10 rounded-2xl bg-primary px-6 py-7 text-white">
          <h2 className="font-display text-2xl font-bold">12. Conclusion</h2>
          <p className="mt-3 leading-7 text-white/85">
            GreenNest demonstrates a complete modern full-stack implementation suitable for an internship
            completion submission. It combines a polished responsive interface with authentication,
            database-backed APIs, role-based functionality, a marketplace workflow, and production
            deployment. The project provides a strong foundation for an eventual commercial platform.
          </p>
          <a
            className="mt-5 inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-bold text-primary"
            href="https://greennest-iota.vercel.app"
            target="_blank"
            rel="noreferrer"
          >
            Open GreenNest <ExternalLink size={16} />
          </a>
        </section>

        <footer className="mt-8 border-t border-outline-variant pt-5 text-sm text-on-surface-variant">
          Repository: https://github.com/reshmaashri/greennest
        </footer>
      </article>
    </main>
  );
}
