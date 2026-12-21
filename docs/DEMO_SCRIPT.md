# ReLoop — 3-minute demo script

One pickup goes all the way round the loop, from a household in Nawabshah to a recycler, and
ends on the admin dashboard. Every step is real: nothing is pre-recorded, and each role's action
shows up in the other tabs straight away.

## Before you record (2 minutes)

1. Open the deployed site (or `npm run dev`) in Chrome.
2. Open the role switcher (bottom corner), choose **Reset demo data**, and confirm.
3. Open four tabs and sign each into one demo account from `/sign-in`:

   | Tab | Role | Account | Suggested size |
   |---|---|---|---|
   | 1 | Household | Ayesha Khan | Desktop |
   | 2 | Collector | Ghulam Rasool | Phone: DevTools device toolbar, 390 px |
   | 3 | Recycler | Mehran Recycling Works | Desktop |
   | 4 | Admin | Sana Memon | Desktop |

4. Put tab 1 on the landing page (`/`), scrolled to the top.

Tabs share the same data but each keeps its own sign-in, so switching tabs switches people.

## The script

**0:00 – Landing (tab 1, `/`)**
- Show the hero, then scroll slowly once through *How it works*. The ring closes station by station.
- Say: *"In Pakistan, scrap is sold by guesswork. ReLoop weighs it fairly, pays cash, and proves it reached a recycler."*
- Click **Try the live demo**, then **Household**. If already signed in, go to `/household`.

**0:20 – Household books a pickup (tab 1)**
- On the dashboard, point at the points balance and the impact tiles.
- Click **Book a pickup**.
- Step 1: tap **Plastic** and leave the estimate. Click **Continue**.
- Step 2: the home address is already chosen. Pick **tomorrow** and **Morning**. Click **Continue**.
- Step 3: review the estimated cash and points, then click **Book pickup**.
- The success screen shows the pickup code, for example **RL-4281**. Click **Track this pickup**: the loop is open at stage 1.

**0:50 – Collector accepts (tab 2, phone width)**
- *Nearby requests* already shows Ayesha's request from Housing Society, with distance and estimated value.
- Tap **Accept**. A toast confirms it.
- Say: *"Collectors are verified kabaris. The household gets a notification right away."*

**1:05 – Collector weighs on the doorstep (tab 2)**
- Tap the orange **Active pickup** banner.
- Tap **Plastic**. On the big number pad, type **4.5** and tap **Set 4.5 kg**.
- The total weight and cash to pay update automatically.
- Tap **Save and ask for confirmation**. The card moves to *Waiting for confirmation*.

**1:25 – Household confirms (tab 1)**
- The pickup page now shows the weighed items and the cash amount.
- Tap **Confirm weight**.
- Say: *"Nothing is final until the household agrees. If the weight looks wrong, they can dispute it instead."*

**1:40 – Collector creates a batch (tab 2)**
- Go to **Batches**. Plastic is grouped under *Ready to batch*: Ayesha's pickup plus another confirmed one.
- **Mehran Recycling Works** is preselected. Tap **Create batch**.
- The batch page shows a **QR code** and a six-character code. Note the code and the total kilos under it.

**1:55 – Recycler receives (tab 3)**
- Go to **Receive batch**. Type the six-character code and click **Find batch**.
  On a phone, **Scan QR code** reads it from tab 2's screen.
- Enter the same weight shown on the collector's screen, then click **Record received weight**.
- A green **Weights match** result appears.
- Say: *"If the recycler's scale differs by more than 5%, the batch is flagged automatically and points are held until an admin reviews it."*

**2:15 – The loop closes (tab 1)**
- Ayesha's pickup is now **Delivered** and the ring is closed.
- Tap **Collect 70 points**. Ayesha earns them: 4.5 kg × 10 for plastic, plus a 25-point loop bonus.
- Optional, 5 seconds: tap **اردو** in the top bar to show the whole app in Urdu, right to left.
  Tap **English** to return.

**2:35 – Admin dashboard (tab 4, `/admin`)**
- KPIs: pickups, kilos recycled, active households and collectors, completion rate, average time to pickup.
- Charts: kilos by material per week, pickups per week, and material share.
- *Needs attention*: collectors waiting for verification, an open dispute and a mismatch flag, each one click away.
- Close on: *"Every kilo is traceable from doorstep to recycler. That is the loop ReLoop closes."*

**3:00 – End**

## If something goes off-script

- **Request not showing for the collector:** check that the collector is **online** (the toggle at the top of *Requests*).
- **Wrong state or stale tab:** reload the tab. Data is shared, so a reload always shows the latest.
- **Start over:** role switcher → **Reset demo data**, then sign each tab in again.
