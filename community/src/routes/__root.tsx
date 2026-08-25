import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
} from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";

import appCss from "../styles.css?url";
import { DensityProvider } from "@/lib/density";
import { IdentityProvider } from "@/lib/identity";
import { LanguageProvider } from "@/lib/i18n/provider";
import { OnboardingGate } from "@/components/onboarding-gate";
import { GoogleAuthProvider } from "@/components/google-auth";
import { AppMobileChrome, ImmersiveHtmlSync } from "@/components/mobile-shell";
import { GlobalCoinBurst } from "@/components/coin-burst";
import { JoinedCommunitiesSync } from "@/lib/use-joined-communities";
import { MetaPixelRoot, META_PIXEL_ID } from "@/components/meta-pixel";
import { organizationJsonLd, pageHead } from "@/lib/seo";
import { BRAND } from "@/lib/site";

const META_PIXEL_BOOT = `!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','${META_PIXEL_ID}');fbq('track','PageView');`;

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">Page not found</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          The page you're looking for doesn't exist or has been moved.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Go home
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: { error: Error; reset: () => void }) {
  console.error(error);
  const router = useRouter();

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          This page didn't load
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Something went wrong on our end. You can try refreshing or head back home.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Try again
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            Go home
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => {
    const seo = pageHead({
      title: "Community — learn, earn and connect",
      description:
        "Syncpedia community for students and professionals — discover events, jobs, gigs, quizzes and earn Syncpedia coins.",
      path: "/",
    });
    return {
      meta: [
        { charSet: "utf-8" },
        { name: "viewport", content: "width=device-width, initial-scale=1" },
        { name: "author", content: "Syncpedia Technologies Pvt Ltd" },
        {
          name: "keywords",
          content:
            "Syncpedia, students, jobs, internships, gigs, quizzes, events, learning, community, college network, earn coins, Hyderabad",
        },
        { name: "theme-color", content: BRAND.themeColor },
        { name: "color-scheme", content: "light" },
        { name: "mobile-web-app-capable", content: "yes" },
        { name: "apple-mobile-web-app-title", content: "Syncpedia" },
        ...seo.meta,
      ],
      links: [
        { rel: "preconnect", href: "https://fonts.googleapis.com" },
        { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
        {
          rel: "stylesheet",
          href: "https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&family=Instrument+Serif:ital@0;1&display=swap",
        },
        { rel: "stylesheet", href: appCss },
        { rel: "manifest", href: "/manifest.webmanifest" },
        { rel: "icon", href: BRAND.favicon, type: "image/png" },
        { rel: "apple-touch-icon", href: BRAND.favicon },
        ...seo.links,
      ],
      scripts: [
        {
          type: "application/ld+json",
          children: JSON.stringify(organizationJsonLd),
        },
      ],
    };
  },
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <HeadContent />
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var p=location.pathname;if(/^\\/(events|courses|internships|gigs|quizzes|messages)\\/[^/]+/.test(p)||p.indexOf("/admin")===0){document.documentElement.setAttribute("data-immersive","true");}var L={en:"en-IN",hi:"hi-IN",bn:"bn-IN",te:"te-IN",mr:"mr-IN",ta:"ta-IN",gu:"gu-IN",kn:"kn-IN",ml:"ml-IN",pa:"pa-IN",or:"or-IN",as:"as-IN",ur:"ur-IN",ne:"ne-IN",sa:"sa-IN",sd:"sd-IN",kok:"kok-IN",mai:"mai-IN",doi:"doi-IN",mni:"mni-IN",sat:"sat-IN",ks:"ks-IN",brx:"brx-IN"};var rtl={ur:1,sd:1,ks:1};var v=localStorage.getItem("syncpedia_language");if(v&&L[v]){document.documentElement.lang=L[v];document.documentElement.dir=rtl[v]?"rtl":"ltr";document.documentElement.dataset.locale=v;}}catch(e){}})();`,
          }}
        />
        <script dangerouslySetInnerHTML={{ __html: META_PIXEL_BOOT }} />
        <noscript>
          <img
            height="1"
            width="1"
            style={{ display: "none" }}
            src={`https://www.facebook.com/tr?id=${META_PIXEL_ID}&ev=PageView&noscript=1`}
            alt=""
          />
        </noscript>
      </head>
      <body suppressHydrationWarning>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

/**
 * SSR + first client paint must be identical or React throws #418.
 * Interactive app UI (localStorage, feature flags, queries) only mounts after hydrate.
 */
function SafeHydrate({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    setReady(true);
  }, []);

  if (!ready) {
    return (
      <div
        className="grid min-h-screen place-items-center bg-[#dce6f0]"
        aria-busy="true"
        suppressHydrationWarning
      >
        <div className="h-10 w-10 animate-pulse rounded-full bg-white/10" aria-hidden />
      </div>
    );
  }

  return <>{children}</>;
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();

  return (
    <QueryClientProvider client={queryClient}>
      <GoogleAuthProvider>
        <DensityProvider>
          <LanguageProvider>
            <IdentityProvider>
              <ImmersiveHtmlSync />
              <SafeHydrate>
                {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
                <MetaPixelRoot />
                <Outlet />
                <GlobalCoinBurst />
                <JoinedCommunitiesSync />
                <AppMobileChrome />
                <OnboardingGate />
              </SafeHydrate>
            </IdentityProvider>
          </LanguageProvider>
        </DensityProvider>
      </GoogleAuthProvider>
    </QueryClientProvider>
  );
}
