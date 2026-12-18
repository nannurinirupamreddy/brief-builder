// Fictional brands written for this project. Every sentence is hand-labeled with the
// brief section it belongs to: positioning, audience, offerings, proof, or none.
// Dev brands are used to tune the classifier; test brands are scored once, untouched.
export type Label = "positioning" | "audience" | "offerings" | "proof" | "none";
export interface FixtureSource { title: string; url: string; sentences: [Label, string][] }
export interface FixtureBrand { brand: string; split: "dev" | "test"; sources: FixtureSource[] }

export const brands: FixtureBrand[] = [
  {
    brand: "Fernhill Coffee Roasters", split: "dev",
    sources: [
      { title: "About", url: "https://fernhill.example/about", sentences: [
        ["positioning", "Fernhill Coffee Roasters is a small-batch roaster that believes great coffee should be traceable to the farm."],
        ["positioning", "Our mission is to pay growers fairly and roast every bean to order."],
        ["audience", "We roast for home brewers who care where their coffee comes from."],
        ["proof", "Since 2014 we have worked directly with 22 farms in Colombia, Ethiopia, and Guatemala."],
        ["none", "Skip to main content."],
        ["proof", "Our roastery runs on 100% renewable electricity."],
        ["none", "Read more about our story below."],
      ]},
      { title: "Shop", url: "https://fernhill.example/shop", sentences: [
        ["offerings", "We offer single-origin beans, seasonal blends, and a decaf roasted with the Swiss Water process."],
        ["offerings", "Our subscription ships fresh beans every two or four weeks."],
        ["audience", "Cafes and offices can order wholesale bags in 5 lb sizes."],
        ["offerings", "Every order includes a brew guide matched to the roast."],
        ["none", "Free shipping on orders over $40."],
        ["none", "Add to cart."],
      ]},
      { title: "Press", url: "https://fernhill.example/press", sentences: [
        ["proof", "Fernhill was named one of the 10 best new roasters by Coffee Review in 2022."],
        ["proof", "More than 8,000 subscribers receive our beans each month."],
        ["proof", "Our Ethiopia Guji scored 94 points in a blind cupping."],
        ["none", "For media inquiries, email press@fernhill.example."],
      ]},
    ],
  },
  {
    brand: "Loopwise", split: "dev",
    sources: [
      { title: "Home", url: "https://loopwise.example", sentences: [
        ["positioning", "Loopwise is the project hub that keeps client work, feedback, and approvals in one place."],
        ["audience", "Built for agencies and in-house creative teams juggling dozens of clients at once."],
        ["positioning", "We believe feedback should never get lost in an email thread again."],
        ["none", "Start your free trial."],
        ["proof", "Teams using Loopwise cut review cycles by 35% on average."],
        ["none", "No credit card required."],
      ]},
      { title: "Features", url: "https://loopwise.example/features", sentences: [
        ["offerings", "Loopwise includes visual proofing, version history, and one-click client approvals."],
        ["offerings", "Our integrations connect with Slack, Figma, and Google Drive."],
        ["offerings", "Plans range from a free tier for freelancers to an enterprise plan with single sign-on."],
        ["audience", "Freelancers can invite clients without asking them to create an account."],
        ["none", "See pricing."],
      ]},
      { title: "Customers", url: "https://loopwise.example/customers", sentences: [
        ["proof", "Over 4,000 agencies in 40 countries manage their client work in Loopwise."],
        ["proof", "Loopwise holds a 4.8 rating from more than 1,200 reviews on G2."],
        ["proof", "Northpeak Studio reduced missed deadlines from 12 a quarter to 2 after switching."],
        ["none", "Watch the customer video."],
      ]},
    ],
  },
  {
    brand: "Harbor & Pine", split: "dev",
    sources: [
      { title: "Our story", url: "https://harborpine.example/story", sentences: [
        ["positioning", "Harbor & Pine makes outdoor clothing that is built to be repaired, not replaced."],
        ["positioning", "We exist to prove that durable gear can also be affordable."],
        ["audience", "Our jackets are made for people who hike, fish, and commute in the same coat."],
        ["proof", "Every garment is backed by a lifetime repair guarantee, and we fixed 11,000 items last year."],
        ["none", "Sign up for our newsletter."],
      ]},
      { title: "Collections", url: "https://harborpine.example/shop", sentences: [
        ["offerings", "The range covers rain shells, insulated parkas, wool base layers, and work pants."],
        ["offerings", "We also sell repair kits with patches and waxed thread."],
        ["audience", "Our kids line is sized for growing families and passes down well."],
        ["offerings", "Trade in a worn jacket and get store credit toward a new one."],
        ["none", "Sizes run true to fit."],
        ["none", "Returns are accepted within 30 days."],
      ]},
      { title: "Impact report", url: "https://harborpine.example/impact", sentences: [
        ["proof", "Since 2018 our trade-in program has kept 48 tons of clothing out of landfills."],
        ["proof", "Harbor & Pine is a certified B Corporation with a score of 112."],
        ["proof", "Eighty percent of our fabrics now come from recycled fibers."],
        ["none", "Download the full report as a PDF."],
      ]},
    ],
  },
  {
    brand: "Kindred Health Clinics", split: "dev",
    sources: [
      { title: "About us", url: "https://kindred.example/about", sentences: [
        ["positioning", "Kindred Health is a network of neighborhood clinics where same-day care feels personal."],
        ["positioning", "Our mission is to make primary care simple, quick, and kind."],
        ["audience", "We care for busy families, students, and older adults who want a doctor close to home."],
        ["proof", "Our 14 clinics saw more than 90,000 patients in 2023."],
        ["none", "Find a location near you."],
      ]},
      { title: "Services", url: "https://kindred.example/services", sentences: [
        ["offerings", "Services include walk-in visits, annual physicals, vaccinations, and lab testing on site."],
        ["offerings", "Patients can book video visits seven days a week."],
        ["audience", "Uninsured patients pay one flat price that is posted before the visit."],
        ["offerings", "We provide care in English, Spanish, and Mandarin."],
        ["none", "Call us for hours."],
      ]},
      { title: "Reviews", url: "https://kindred.example/reviews", sentences: [
        ["proof", "The average wait time across our clinics is 11 minutes."],
        ["proof", "Ninety-six percent of patients say they would recommend Kindred to a friend."],
        ["none", "Leave a review on our website."],
        ["proof", "Kindred won the 2023 Community Health Award from the county board."],
      ]},
    ],
  },
  {
    brand: "Brightlane Bank", split: "test",
    sources: [
      { title: "Who we are", url: "https://brightlane.example/about", sentences: [
        ["positioning", "Brightlane is a community bank that puts local businesses first."],
        ["positioning", "We believe banking decisions should be made by people who know your town."],
        ["audience", "We serve small business owners, first-time homebuyers, and nonprofits across the valley."],
        ["proof", "Brightlane has lent more than $600 million to local businesses since 1998."],
        ["none", "Log in to online banking."],
        ["none", "Member FDIC."],
      ]},
      { title: "Accounts", url: "https://brightlane.example/accounts", sentences: [
        ["offerings", "Choose from free checking, high-yield savings, and certificates of deposit."],
        ["offerings", "Our small business loans include lines of credit and equipment financing."],
        ["audience", "Students under 24 get checking with no monthly fees."],
        ["offerings", "Every account comes with mobile deposit and real-time fraud alerts."],
        ["none", "Rates are subject to change."],
      ]},
      { title: "News", url: "https://brightlane.example/news", sentences: [
        ["proof", "Brightlane was rated a 5-star bank by Bauer Financial for 40 straight quarters."],
        ["proof", "Our branches answered 98% of customer calls within one minute last year."],
        ["proof", "Employees volunteered 6,500 hours with local schools in 2023."],
        ["none", "View all press releases."],
      ]},
    ],
  },
  {
    brand: "Tidewater Bikes", split: "test",
    sources: [
      { title: "About", url: "https://tidewater.example/about", sentences: [
        ["positioning", "Tidewater Bikes builds electric bikes that make car-free errands the easy choice."],
        ["positioning", "We think the best commute is the one you look forward to."],
        ["audience", "Our bikes are designed for city riders and parents hauling kids and groceries."],
        ["proof", "Tidewater riders have logged over 12 million miles on our app."],
        ["none", "Book a test ride."],
      ]},
      { title: "Bikes", url: "https://tidewater.example/bikes", sentences: [
        ["offerings", "The lineup includes a folding commuter, a long-tail cargo bike, and a step-through cruiser."],
        ["offerings", "Every bike ships with a removable battery that goes 60 miles per charge."],
        ["offerings", "We offer financing, a 30-day ride guarantee, and mobile repair visits."],
        ["audience", "Riders over 6 feet tall can order an extended frame."],
        ["none", "Compare models."],
        ["none", "Accessories sold separately."],
      ]},
      { title: "Reviews", url: "https://tidewater.example/reviews", sentences: [
        ["proof", "Bike Magazine named the Tidewater Hauler the best cargo e-bike of 2023."],
        ["proof", "More than 25,000 customers have rated us 4.7 out of 5 stars."],
        ["none", "Share your ride on social media."],
      ]},
    ],
  },
  {
    brand: "Quillmark", split: "test",
    sources: [
      { title: "Home", url: "https://quillmark.example", sentences: [
        ["positioning", "Quillmark is a writing tutor app that gives students feedback the way a good teacher would."],
        ["audience", "Made for middle and high school students who want to become stronger writers."],
        ["positioning", "Our goal is to help every student find their voice, not to write for them."],
        ["none", "Download on the App Store."],
        ["proof", "Students who used Quillmark for a semester raised their essay scores by 18% on average."],
      ]},
      { title: "For schools", url: "https://quillmark.example/schools", sentences: [
        ["offerings", "Quillmark provides essay feedback, grammar lessons, and a plagiarism check in one dashboard."],
        ["audience", "Teachers can assign prompts and track each class's progress."],
        ["offerings", "District plans include rostering, privacy controls, and training for staff."],
        ["none", "Request a demo for your district."],
        ["offerings", "The app works on Chromebooks, iPads, and the web."],
      ]},
      { title: "Results", url: "https://quillmark.example/results", sentences: [
        ["proof", "Over 300 schools in 18 states use Quillmark in their classrooms."],
        ["proof", "Quillmark is certified under the Student Privacy Pledge."],
        ["proof", "Teachers report saving about 5 hours a week on grading."],
        ["none", "Read the full study."],
      ]},
    ],
  },
  {
    brand: "Ember Home Energy", split: "test",
    sources: [
      { title: "About", url: "https://ember.example/about", sentences: [
        ["positioning", "Ember Home Energy is a solar installer focused on honest quotes and fast installs."],
        ["positioning", "We started Ember because homeowners deserve clear numbers before they commit."],
        ["audience", "We work with homeowners across Long Island who want lower bills and backup power."],
        ["proof", "Ember has installed solar on more than 3,200 homes since 2015."],
        ["none", "Get your free quote."],
      ]},
      { title: "Solutions", url: "https://ember.example/solutions", sentences: [
        ["offerings", "We design rooftop solar systems, home batteries, and EV chargers."],
        ["offerings", "Every install includes permits, monitoring, and a 25-year warranty."],
        ["audience", "Landlords with multi-family buildings can get a shared system for tenants."],
        ["offerings", "Financing options include leases, loans, and cash purchase."],
        ["none", "Incentives vary by town."],
      ]},
      { title: "Reviews", url: "https://ember.example/reviews", sentences: [
        ["proof", "The average Ember customer cut their electric bill by 62% in the first year."],
        ["proof", "Ember holds an A+ rating with the Better Business Bureau."],
        ["proof", "Our crews finish most installs in one day."],
        ["none", "See photos from recent projects."],
      ]},
    ],
  },
];
