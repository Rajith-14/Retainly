package com.Retainly.service;

import org.springframework.stereotype.Service;

import java.util.LinkedHashMap;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

@Service
public class MerchantNormalizer {

    /*
     * LinkedHashMap preserves insertion order.
     *
     * IMPORTANT:
     * More specific patterns MUST appear before
     * generic patterns.
     *
     * Example:
     *
     * "github copilot" before "github"
     * "youtube music" before "youtube"
     * "youtube premium" before "youtube"
     * "swiggy one" before "swiggy"
     */
    private static final Map<String, String>
            MERCHANT_PATTERNS =
            new LinkedHashMap<>();


    /*
     * Merchants/services that are commonly
     * subscription based.
     *
     * This can be used by GmailService and
     * SubscriptionDetectionService.
     */
    private static final Set<String>
            KNOWN_SUBSCRIPTION_MERCHANTS =
            Set.of(

                    "netflix",
                    "amazon prime",
                    "jiohotstar",
                    "disney plus",
                    "youtube premium",
                    "youtube music",
                    "sonyliv",
                    "zee5",
                    "aha",
                    "sun nxt",
                    "mubi",

                    "spotify",
                    "apple music",
                    "gaana",
                    "jiosaavn",
                    "audible",
                    "kuku fm",
                    "pocket fm",

                    "google one",
                    "icloud",
                    "dropbox",
                    "microsoft onedrive",
                    "microsoft 365",
                    "mega",
                    "pcloud",
                    "box",

                    "aws",
                    "google cloud",
                    "microsoft azure",
                    "digitalocean",
                    "cloudflare",
                    "vercel",
                    "netlify",
                    "render",
                    "heroku",
                    "mongodb atlas",
                    "firebase",
                    "supabase",
                    "hostinger",

                    "chatgpt",
                    "claude",
                    "google gemini",
                    "perplexity",
                    "midjourney",
                    "cursor",
                    "github copilot",

                    "adobe creative cloud",
                    "canva",
                    "notion",
                    "grammarly",
                    "slack",
                    "zoom",
                    "figma",
                    "jetbrains",
                    "linkedin premium",

                    "swiggy one",
                    "zomato gold",

                    "cult.fit",
                    "healthifyme",
                    "fitpass",

                    "coursera",
                    "skillshare",
                    "linkedin learning",
                    "duolingo",
                    "unacademy",

                    "xbox game pass",
                    "playstation plus",
                    "ea play",

                    "nordvpn",
                    "expressvpn",
                    "surfshark",
                    "proton",

                    "jiofiber",
                    "airtel xstream",
                    "act fibernet",
                    "bsnl fiber",

                    "times of india",
                    "the hindu",
                    "economic times",
                    "medium",

                    "tradingview",
                    "tickertape",
                    "screener"
            );


    static {

        // =====================================================
        // GOOGLE PLAY / GOOGLE ONE
        // =====================================================

        /*
         * IMPORTANT:
         *
         * Your Google One receipt contains:
         *
         * 30 GB (Google One)
         * Google Play
         *
         * Google One must be detected BEFORE
         * generic Google-related patterns.
         */

        add(
                "google one",
                "google one"
        );

        add(
                "googleone",
                "google one"
        );

        add(
                "google storage",
                "google one"
        );

        add(
                "google drive storage",
                "google one"
        );

        add(
                "30 gb (google one)",
                "google one"
        );

        add(
                "100 gb (google one)",
                "google one"
        );

        add(
                "200 gb (google one)",
                "google one"
        );

        add(
                "2 tb (google one)",
                "google one"
        );


        // =====================================================
        // VIDEO / OTT
        // =====================================================

        add(
                "netflix",
                "netflix"
        );

        add(
                "prime video",
                "amazon prime"
        );

        add(
                "amazon prime",
                "amazon prime"
        );

        add(
                "jiohotstar",
                "jiohotstar"
        );

        add(
                "jio hotstar",
                "jiohotstar"
        );

        add(
                "disney+ hotstar",
                "jiohotstar"
        );

        add(
                "hotstar",
                "jiohotstar"
        );

        add(
                "disney plus",
                "disney plus"
        );

        add(
                "disney+",
                "disney plus"
        );


        /*
         * Specific YouTube products before
         * generic "youtube".
         */

        add(
                "youtube music premium",
                "youtube music"
        );

        add(
                "youtube music",
                "youtube music"
        );

        add(
                "youtube premium",
                "youtube premium"
        );

        add(
                "youtube",
                "youtube"
        );


        add(
                "sony liv",
                "sonyliv"
        );

        add(
                "sonyliv",
                "sonyliv"
        );

        add(
                "zee5",
                "zee5"
        );

        add(
                "aha",
                "aha"
        );

        add(
                "sun nxt",
                "sun nxt"
        );

        add(
                "sunnxt",
                "sun nxt"
        );

        add(
                "mubi",
                "mubi"
        );


        // =====================================================
        // MUSIC
        // =====================================================

        add(
                "spotify premium",
                "spotify"
        );

        add(
                "spotify",
                "spotify"
        );

        add(
                "apple music",
                "apple music"
        );

        add(
                "gaana",
                "gaana"
        );

        add(
                "jiosaavn",
                "jiosaavn"
        );

        add(
                "saavn",
                "jiosaavn"
        );

        add(
                "audible",
                "audible"
        );

        add(
                "kuku fm",
                "kuku fm"
        );

        add(
                "pocket fm",
                "pocket fm"
        );


        // =====================================================
        // CLOUD STORAGE
        // =====================================================

        add(
                "icloud+",
                "icloud"
        );

        add(
                "icloud",
                "icloud"
        );

        /*
         * Apple bank statement billing.
         *
         * This is generic Apple billing, so
         * normalize to "apple".
         */

        add(
                "apple.com/bill",
                "apple"
        );

        add(
                "apple com bill",
                "apple"
        );

        add(
                "dropbox",
                "dropbox"
        );

        add(
                "microsoft onedrive",
                "microsoft onedrive"
        );

        add(
                "onedrive",
                "microsoft onedrive"
        );

        add(
                "office 365",
                "microsoft 365"
        );

        add(
                "microsoft 365",
                "microsoft 365"
        );

        add(
                "mega.nz",
                "mega"
        );

        add(
                "mega",
                "mega"
        );

        add(
                "pcloud",
                "pcloud"
        );

        add(
                "box.com",
                "box"
        );


        // =====================================================
        // CLOUD / DEVELOPER SERVICES
        // =====================================================

        add(
                "amazon web services",
                "aws"
        );

        add(
                "aws.amazon",
                "aws"
        );

        add(
                "aws",
                "aws"
        );

        add(
                "google cloud platform",
                "google cloud"
        );

        add(
                "google cloud",
                "google cloud"
        );

        add(
                "gcp",
                "google cloud"
        );

        add(
                "microsoft azure",
                "microsoft azure"
        );

        add(
                "azure",
                "microsoft azure"
        );

        add(
                "digitalocean",
                "digitalocean"
        );

        add(
                "cloudflare",
                "cloudflare"
        );

        add(
                "vercel",
                "vercel"
        );

        add(
                "netlify",
                "netlify"
        );

        add(
                "render.com",
                "render"
        );

        add(
                "render",
                "render"
        );

        add(
                "heroku",
                "heroku"
        );

        add(
                "mongodb atlas",
                "mongodb atlas"
        );

        add(
                "mongodb",
                "mongodb atlas"
        );

        add(
                "firebase",
                "firebase"
        );

        add(
                "supabase",
                "supabase"
        );


        /*
         * Specific GitHub service BEFORE GitHub.
         */

        add(
                "github copilot",
                "github copilot"
        );

        add(
                "copilot pro",
                "github copilot"
        );

        add(
                "github",
                "github"
        );

        add(
                "gitlab",
                "gitlab"
        );

        add(
                "hostinger",
                "hostinger"
        );

        add(
                "godaddy",
                "godaddy"
        );

        add(
                "namecheap",
                "namecheap"
        );


        // =====================================================
        // AI
        // =====================================================

        add(
                "chatgpt plus",
                "chatgpt"
        );

        add(
                "chatgpt pro",
                "chatgpt"
        );

        add(
                "chatgpt",
                "chatgpt"
        );

        add(
                "openai",
                "chatgpt"
        );

        add(
                "claude pro",
                "claude"
        );

        add(
                "claude",
                "claude"
        );

        add(
                "anthropic",
                "claude"
        );

        add(
                "gemini advanced",
                "google gemini"
        );

        add(
                "google gemini",
                "google gemini"
        );

        add(
                "gemini",
                "google gemini"
        );

        add(
                "perplexity pro",
                "perplexity"
        );

        add(
                "perplexity",
                "perplexity"
        );

        add(
                "midjourney",
                "midjourney"
        );

        add(
                "cursor pro",
                "cursor"
        );

        add(
                "cursor",
                "cursor"
        );


        // =====================================================
        // PRODUCTIVITY / SOFTWARE
        // =====================================================

        add(
                "adobe creative cloud",
                "adobe creative cloud"
        );

        add(
                "adobe",
                "adobe creative cloud"
        );

        add(
                "canva pro",
                "canva"
        );

        add(
                "canva",
                "canva"
        );

        add(
                "notion",
                "notion"
        );

        add(
                "grammarly",
                "grammarly"
        );

        add(
                "slack",
                "slack"
        );

        add(
                "zoom",
                "zoom"
        );

        add(
                "figma",
                "figma"
        );

        add(
                "jetbrains",
                "jetbrains"
        );

        add(
                "linkedin premium",
                "linkedin premium"
        );

        add(
                "linkedin learning",
                "linkedin learning"
        );


        // =====================================================
        // FOOD MEMBERSHIPS
        // =====================================================

        /*
         * Membership before generic merchant.
         */

        add(
                "swiggy one",
                "swiggy one"
        );

        add(
                "swiggy",
                "swiggy"
        );

        add(
                "zomato gold",
                "zomato gold"
        );

        add(
                "zomato",
                "zomato"
        );


        // =====================================================
        // FITNESS
        // =====================================================

        add(
                "cult.fit",
                "cult.fit"
        );

        add(
                "cultfit",
                "cult.fit"
        );

        add(
                "healthifyme",
                "healthifyme"
        );

        add(
                "fitpass",
                "fitpass"
        );


        // =====================================================
        // EDUCATION
        // =====================================================

        add(
                "coursera plus",
                "coursera"
        );

        add(
                "coursera",
                "coursera"
        );

        add(
                "udemy",
                "udemy"
        );

        add(
                "skillshare",
                "skillshare"
        );

        add(
                "duolingo super",
                "duolingo"
        );

        add(
                "super duolingo",
                "duolingo"
        );

        add(
                "duolingo",
                "duolingo"
        );

        add(
                "unacademy",
                "unacademy"
        );


        // =====================================================
        // GAMING
        // =====================================================

        add(
                "xbox game pass",
                "xbox game pass"
        );

        add(
                "game pass",
                "xbox game pass"
        );

        add(
                "playstation plus",
                "playstation plus"
        );

        add(
                "ps plus",
                "playstation plus"
        );

        add(
                "ea play",
                "ea play"
        );

        add(
                "steam",
                "steam"
        );


        // =====================================================
        // VPN / SECURITY
        // =====================================================

        add(
                "nordvpn",
                "nordvpn"
        );

        add(
                "nord vpn",
                "nordvpn"
        );

        add(
                "expressvpn",
                "expressvpn"
        );

        add(
                "surfshark",
                "surfshark"
        );

        add(
                "proton vpn",
                "proton"
        );

        add(
                "proton",
                "proton"
        );


        // =====================================================
        // INTERNET / TELECOM
        // =====================================================

        add(
                "jiofiber",
                "jiofiber"
        );

        add(
                "jio fiber",
                "jiofiber"
        );

        add(
                "airtel xstream",
                "airtel xstream"
        );

        add(
                "act fibernet",
                "act fibernet"
        );

        add(
                "bsnl fiber",
                "bsnl fiber"
        );


        // =====================================================
        // NEWS
        // =====================================================

        add(
                "times of india",
                "times of india"
        );

        add(
                "the hindu",
                "the hindu"
        );

        add(
                "economic times",
                "economic times"
        );

        add(
                "medium membership",
                "medium"
        );

        add(
                "medium",
                "medium"
        );


        // =====================================================
        // FINANCE
        // =====================================================

        add(
                "tradingview",
                "tradingview"
        );

        add(
                "tickertape",
                "tickertape"
        );

        add(
                "screener",
                "screener"
        );


        // =====================================================
        // TRAVEL / TRANSPORT
        // =====================================================

        /*
         * These are identifiable merchants,
         * but normally NOT subscriptions.
         */

        add(
                "make my trip",
                "makemytrip"
        );

        add(
                "makemytrip",
                "makemytrip"
        );

        add(
                "goibibo",
                "goibibo"
        );

        add(
                "booking.com",
                "booking.com"
        );

        add(
                "airbnb",
                "airbnb"
        );

        add(
                "cleartrip",
                "cleartrip"
        );

        add(
                "ixigo",
                "ixigo"
        );

        add(
                "redbus",
                "redbus"
        );

        add(
                "irctc",
                "irctc"
        );

        add(
                "indigo",
                "indigo"
        );

        add(
                "air india",
                "air india"
        );

        add(
                "akasa air",
                "akasa air"
        );

        add(
                "akasa",
                "akasa air"
        );

        add(
                "vistara",
                "vistara"
        );

        add(
                "uber",
                "uber"
        );

        add(
                "ola",
                "ola"
        );

        add(
                "rapido",
                "rapido"
        );
    }


    // =========================================================
    // HELPER FOR STATIC MAP
    // =========================================================

    private static void add(
            String pattern,
            String normalized) {

        MERCHANT_PATTERNS.put(
                pattern,
                normalized
        );
    }


    // =========================================================
    // NORMALIZE
    // =========================================================

    public String normalize(
            String description) {

        if (description == null ||
                description.isBlank()) {

            return "unknown";
        }


        String text =

                description
                        .toLowerCase(
                                Locale.ROOT
                        )
                        .replace(
                                '\u00A0',
                                ' '
                        )
                        .trim();


        /*
         * Search original text first.
         *
         * This preserves useful characters like:
         *
         * disney+
         * apple.com/bill
         * box.com
         */

        for (

                Map.Entry<String, String>
                        entry

                : MERCHANT_PATTERNS.entrySet()

        ) {

            if (

                    text.contains(
                            entry.getKey()
                    )

            ) {

                return entry.getValue();
            }
        }


        // =====================================================
        // GENERIC BANK DESCRIPTION CLEANUP
        // =====================================================

        text =

                text.replaceAll(

                        "\\b(" +

                                "upi|" +
                                "pos|" +
                                "ecs|" +
                                "ach|" +
                                "nach|" +
                                "si|" +
                                "autopay|" +
                                "auto pay|" +
                                "debit|" +
                                "credit|" +
                                "payment|" +
                                "paid|" +
                                "txn|" +
                                "transaction|" +
                                "purchase|" +
                                "merchant|" +
                                "ref|" +
                                "reference|" +
                                "order" +

                                ")\\b",

                        " "

                );


        /*
         * Remove UPI handles where possible.
         */

        text =

                text.replaceAll(

                        "[a-z0-9._-]+@[a-z0-9._-]+",

                        " "

                );


        /*
         * Remove long numeric identifiers.
         */

        text =

                text.replaceAll(

                        "\\b\\d{4,}\\b",

                        " "

                );


        /*
         * Remove remaining numbers.
         */

        text =

                text.replaceAll(

                        "\\d+",

                        " "

                );


        /*
         * Replace separators.
         */

        text =

                text.replaceAll(

                        "[/_*#|:;,@()\\[\\]{}<>-]+",

                        " "

                );


        /*
         * Keep alphabetic merchant text.
         */

        text =

                text.replaceAll(

                        "[^a-z. +&]",

                        " "

                );


        text =

                text.replaceAll(

                                "\\s+",

                                " "

                        )

                        .trim();


        /*
         * Run known merchant matching AGAIN
         * after cleanup.
         */

        for (

                Map.Entry<String, String>
                        entry

                : MERCHANT_PATTERNS.entrySet()

        ) {

            if (

                    text.contains(
                            entry.getKey()
                    )

            ) {

                return entry.getValue();
            }
        }


        if (text.isBlank()) {

            return "unknown";
        }


        /*
         * Prevent giant transaction descriptions
         * becoming merchant names.
         */

        String[] words =

                text.split(
                        "\\s+"
                );


        if (words.length > 5) {

            StringBuilder shortened =

                    new StringBuilder();


            for (

                    int i = 0;

                    i < 5;

                    i++

            ) {

                if (i > 0) {

                    shortened.append(
                            " "
                    );
                }


                shortened.append(
                        words[i]
                );
            }


            text =
                    shortened.toString();
        }


        return text;
    }


    // =========================================================
    // KNOWN SUBSCRIPTION MERCHANT
    // =========================================================

    public boolean isKnownSubscriptionMerchant(
            String normalized) {

        if (normalized == null ||
                normalized.isBlank()) {

            return false;
        }


        return KNOWN_SUBSCRIPTION_MERCHANTS

                .contains(

                        normalized
                                .trim()
                                .toLowerCase(
                                        Locale.ROOT
                                )

                );
    }


    // =========================================================
    // DISPLAY NAME
    // =========================================================

    public String displayName(
            String normalized) {

        if (normalized == null ||
                normalized.isBlank()) {

            return "Unknown";
        }


        String value =

                normalized
                        .trim()
                        .toLowerCase(
                                Locale.ROOT
                        );


        return switch (
                value
                ) {

            // Entertainment

            case "netflix" ->
                    "Netflix";

            case "amazon prime" ->
                    "Amazon Prime";

            case "jiohotstar" ->
                    "JioHotstar";

            case "disney plus" ->
                    "Disney+";

            case "youtube" ->
                    "YouTube";

            case "youtube premium" ->
                    "YouTube Premium";

            case "sonyliv" ->
                    "Sony LIV";

            case "zee5" ->
                    "ZEE5";

            case "aha" ->
                    "Aha";

            case "sun nxt" ->
                    "Sun NXT";

            case "mubi" ->
                    "MUBI";


            // Music

            case "spotify" ->
                    "Spotify";

            case "apple music" ->
                    "Apple Music";

            case "youtube music" ->
                    "YouTube Music";

            case "gaana" ->
                    "Gaana";

            case "jiosaavn" ->
                    "JioSaavn";

            case "audible" ->
                    "Audible";

            case "kuku fm" ->
                    "Kuku FM";

            case "pocket fm" ->
                    "Pocket FM";


            // Google / Apple

            case "google one" ->
                    "Google One";

            case "apple" ->
                    "Apple";

            case "icloud" ->
                    "iCloud+";


            // Cloud Storage

            case "dropbox" ->
                    "Dropbox";

            case "microsoft onedrive" ->
                    "Microsoft OneDrive";

            case "microsoft 365" ->
                    "Microsoft 365";

            case "mega" ->
                    "MEGA";

            case "pcloud" ->
                    "pCloud";

            case "box" ->
                    "Box";


            // Cloud

            case "aws" ->
                    "Amazon Web Services";

            case "google cloud" ->
                    "Google Cloud";

            case "microsoft azure" ->
                    "Microsoft Azure";

            case "digitalocean" ->
                    "DigitalOcean";

            case "cloudflare" ->
                    "Cloudflare";

            case "vercel" ->
                    "Vercel";

            case "netlify" ->
                    "Netlify";

            case "render" ->
                    "Render";

            case "heroku" ->
                    "Heroku";

            case "mongodb atlas" ->
                    "MongoDB Atlas";

            case "firebase" ->
                    "Firebase";

            case "supabase" ->
                    "Supabase";

            case "github" ->
                    "GitHub";

            case "github copilot" ->
                    "GitHub Copilot";

            case "gitlab" ->
                    "GitLab";

            case "hostinger" ->
                    "Hostinger";

            case "godaddy" ->
                    "GoDaddy";

            case "namecheap" ->
                    "Namecheap";


            // AI

            case "chatgpt" ->
                    "ChatGPT";

            case "claude" ->
                    "Claude";

            case "google gemini" ->
                    "Google Gemini";

            case "perplexity" ->
                    "Perplexity";

            case "midjourney" ->
                    "Midjourney";

            case "cursor" ->
                    "Cursor";


            // Software

            case "adobe creative cloud" ->
                    "Adobe Creative Cloud";

            case "canva" ->
                    "Canva";

            case "notion" ->
                    "Notion";

            case "grammarly" ->
                    "Grammarly";

            case "slack" ->
                    "Slack";

            case "zoom" ->
                    "Zoom";

            case "figma" ->
                    "Figma";

            case "jetbrains" ->
                    "JetBrains";

            case "linkedin premium" ->
                    "LinkedIn Premium";


            // Food

            case "swiggy one" ->
                    "Swiggy One";

            case "swiggy" ->
                    "Swiggy";

            case "zomato gold" ->
                    "Zomato Gold";

            case "zomato" ->
                    "Zomato";


            // Fitness

            case "cult.fit" ->
                    "Cult.fit";

            case "healthifyme" ->
                    "HealthifyMe";

            case "fitpass" ->
                    "FITPASS";


            // Education

            case "coursera" ->
                    "Coursera";

            case "udemy" ->
                    "Udemy";

            case "skillshare" ->
                    "Skillshare";

            case "linkedin learning" ->
                    "LinkedIn Learning";

            case "duolingo" ->
                    "Duolingo";

            case "unacademy" ->
                    "Unacademy";


            // Gaming

            case "xbox game pass" ->
                    "Xbox Game Pass";

            case "playstation plus" ->
                    "PlayStation Plus";

            case "steam" ->
                    "Steam";

            case "ea play" ->
                    "EA Play";


            // VPN

            case "nordvpn" ->
                    "NordVPN";

            case "expressvpn" ->
                    "ExpressVPN";

            case "surfshark" ->
                    "Surfshark";

            case "proton" ->
                    "Proton";


            // Telecom

            case "jiofiber" ->
                    "JioFiber";

            case "airtel xstream" ->
                    "Airtel Xstream Fiber";

            case "act fibernet" ->
                    "ACT Fibernet";

            case "bsnl fiber" ->
                    "BSNL Fiber";


            // News

            case "times of india" ->
                    "Times of India";

            case "the hindu" ->
                    "The Hindu";

            case "economic times" ->
                    "The Economic Times";

            case "medium" ->
                    "Medium";


            // Finance

            case "tradingview" ->
                    "TradingView";

            case "tickertape" ->
                    "Tickertape";

            case "screener" ->
                    "Screener";


            // Travel

            case "uber" ->
                    "Uber";

            case "ola" ->
                    "Ola";

            case "rapido" ->
                    "Rapido";

            case "makemytrip" ->
                    "MakeMyTrip";

            case "goibibo" ->
                    "Goibibo";

            case "booking.com" ->
                    "Booking.com";

            case "airbnb" ->
                    "Airbnb";

            case "cleartrip" ->
                    "Cleartrip";

            case "ixigo" ->
                    "Ixigo";

            case "redbus" ->
                    "redBus";

            case "irctc" ->
                    "IRCTC";

            case "indigo" ->
                    "IndiGo";

            case "air india" ->
                    "Air India";

            case "akasa air" ->
                    "Akasa Air";

            case "vistara" ->
                    "Vistara";


            default ->

                    capitalizeWords(
                            value
                    );
        };
    }


    // =========================================================
    // CATEGORY
    // =========================================================

    public String detectCategory(
            String normalized) {

        if (normalized == null ||
                normalized.isBlank()) {

            return "Other";
        }


        String value =

                normalized
                        .trim()
                        .toLowerCase(
                                Locale.ROOT
                        );


        return switch (
                value
                ) {

            case "netflix",
                 "amazon prime",
                 "jiohotstar",
                 "disney plus",
                 "youtube",
                 "youtube premium",
                 "sonyliv",
                 "zee5",
                 "aha",
                 "sun nxt",
                 "mubi" ->

                    "Entertainment";


            case "spotify",
                 "apple music",
                 "youtube music",
                 "gaana",
                 "jiosaavn",
                 "audible",
                 "kuku fm",
                 "pocket fm" ->

                    "Music & Audio";


            case "google one",
                 "icloud",
                 "dropbox",
                 "microsoft onedrive",
                 "mega",
                 "pcloud",
                 "box" ->

                    "Cloud Storage";


            case "aws",
                 "google cloud",
                 "microsoft azure",
                 "digitalocean",
                 "cloudflare",
                 "vercel",
                 "netlify",
                 "render",
                 "heroku",
                 "mongodb atlas",
                 "firebase",
                 "supabase",
                 "hostinger",
                 "godaddy",
                 "namecheap" ->

                    "Cloud & Hosting";


            case "chatgpt",
                 "claude",
                 "google gemini",
                 "perplexity",
                 "midjourney",
                 "cursor",
                 "github copilot" ->

                    "AI Tools";


            case "microsoft 365",
                 "github",
                 "gitlab",
                 "adobe creative cloud",
                 "canva",
                 "notion",
                 "grammarly",
                 "slack",
                 "zoom",
                 "figma",
                 "jetbrains",
                 "linkedin premium" ->

                    "Software & Productivity";


            case "uber",
                 "ola",
                 "rapido",
                 "makemytrip",
                 "goibibo",
                 "booking.com",
                 "airbnb",
                 "cleartrip",
                 "ixigo",
                 "redbus",
                 "irctc",
                 "indigo",
                 "air india",
                 "akasa air",
                 "vistara" ->

                    "Travel & Transport";


            case "swiggy",
                 "swiggy one",
                 "zomato",
                 "zomato gold" ->

                    "Food & Delivery";


            case "cult.fit",
                 "healthifyme",
                 "fitpass" ->

                    "Fitness & Health";


            case "coursera",
                 "udemy",
                 "skillshare",
                 "linkedin learning",
                 "duolingo",
                 "unacademy" ->

                    "Education";


            case "xbox game pass",
                 "playstation plus",
                 "steam",
                 "ea play" ->

                    "Gaming";


            case "nordvpn",
                 "expressvpn",
                 "surfshark",
                 "proton" ->

                    "Security & VPN";


            case "jiofiber",
                 "airtel xstream",
                 "act fibernet",
                 "bsnl fiber" ->

                    "Internet & Telecom";


            case "times of india",
                 "the hindu",
                 "economic times",
                 "medium" ->

                    "News & Publications";


            case "tradingview",
                 "tickertape",
                 "screener" ->

                    "Finance";


            case "apple" ->

                    "Software & Productivity";


            default ->

                    "Other";
        };
    }


    // =========================================================
    // FALSE POSITIVE / ORDINARY PURCHASE MERCHANT
    // =========================================================

    public boolean isHighFalsePositiveMerchant(
            String normalized) {

        if (normalized == null ||
                normalized.isBlank()) {

            return false;
        }


        String value =

                normalized
                        .trim()
                        .toLowerCase(
                                Locale.ROOT
                        );


        return switch (
                value
                ) {

            case "uber",
                 "ola",
                 "rapido",

                 "makemytrip",
                 "goibibo",
                 "booking.com",
                 "airbnb",
                 "cleartrip",
                 "ixigo",
                 "redbus",
                 "irctc",

                 "indigo",
                 "air india",
                 "akasa air",
                 "vistara",

                 "swiggy",
                 "zomato",

                 "udemy",
                 "steam" ->

                    true;


            default ->

                    false;
        };
    }


    // =========================================================
    // CAPITALIZE
    // =========================================================

    private String capitalizeWords(
            String value) {

        if (value == null ||
                value.isBlank()) {

            return "Unknown";
        }


        String[] words =

                value.split(
                        "\\s+"
                );


        StringBuilder result =

                new StringBuilder();


        for (String word
                : words) {

            if (word == null ||
                    word.isBlank()) {

                continue;
            }


            if (!result.isEmpty()) {

                result.append(
                        " "
                );
            }


            result.append(

                    Character.toUpperCase(
                            word.charAt(0)
                    )

            );


            if (word.length() > 1) {

                result.append(

                        word.substring(
                                1
                        )

                );
            }
        }


        if (result.isEmpty()) {

            return "Unknown";
        }


        return result.toString();
    }
}