package com.thermaltwin;

import org.springframework.web.bind.annotation.*;
import java.util.*;

@RestController
@RequestMapping("/api")
@CrossOrigin(origins = "*")
public class SimulationController {

    public record SimRequest(
        double outdoorPeakC, double solarKw, int acCount,
        double peakRate, double offPeakRate, double exportRate,
        double homeSizeSqFt) {}

    public record Hour(int hour, double outdoorC, double indoorNormalC,
        double indoorTwinC, double solarKwh, double costNormalRs, double costTwinRs) {}

    @PostMapping("/simulate")
    public Map<String, Object> simulate(@RequestBody SimRequest r) {
        double peak = r.peakRate() > 0 ? r.peakRate() : 46.85;
        double off = r.offPeakRate() > 0 ? r.offPeakRate() : 34.53;
        double exp = r.exportRate() > 0 ? r.exportRate() : 8.13;
        double sizeFactor = Math.max(0.6, r.homeSizeSqFt() / 1500.0);

        // RC thermal model: indoor temp moves toward outdoor, AC pulls down.
        // Twin pre-cools during solar hours, coasts during peak tariff.
        double indoorNormal = 28, indoorTwin = 28;
        double totalNormal = 0, totalTwin = 0;
        List<Hour> hours = new ArrayList<>();

        for (int h = 0; h < 24; h++) {
            double outdoor = r.outdoorPeakC() - 7 + 7 * Math.sin((h - 9) * Math.PI / 12.0);
            double solar = Math.max(0, r.solarKw() * Math.sin((h - 6) * Math.PI / 12.0));
            if (h < 6 || h > 18) solar = 0;
            double rate = (h >= 18 && h < 22) ? peak : off;

            // Normal: AC on when indoor > 26, mostly evening
            double acNormal = indoorNormal > 24.5 ? r.acCount() * 1.2 : 0;
            indoorNormal += (outdoor - indoorNormal) * 0.08 * sizeFactor - acNormal * 0.55;

            // Twin: pre-cool 10-15 solar hours, coast 18-22 peak
            boolean precool = h >= 10 && h < 15;
            boolean peakHour = h >= 18 && h < 22;
            double target = precool ? 23.5 : (peakHour ? 27.5 : 26);
            double acTwin = indoorTwin > target ? r.acCount() * 1.2 * (peakHour ? 0.25 : 1.0) : 0;
            indoorTwin += (outdoor - indoorTwin) * 0.08 * sizeFactor - acTwin * 0.55;

            double netNormal = Math.max(0, acNormal - solar);
            double netTwin = Math.max(0, acTwin - solar);
            double exportNormal = Math.max(0, solar - acNormal) * exp;
            double exportTwin = Math.max(0, solar - acTwin) * exp;
            double costNormal = netNormal * rate - exportNormal;
            double costTwin = netTwin * rate - exportTwin;
            totalNormal += costNormal;
            totalTwin += costTwin;

            hours.add(new Hour(h, round(outdoor), round(indoorNormal), round(indoorTwin),
                    round(solar), round(costNormal), round(costTwin)));
        }
        double dailySaving = totalNormal - totalTwin;
        return Map.of(
            "dailyCostNormalRs", round(totalNormal),
            "exportCreditNormalRs", round(Math.max(0,-totalNormal)),
            "dailyCostTwinRs", round(totalTwin),
            "exportCreditTwinRs", round(Math.max(0,-totalTwin)),
            "dailySavingRs", round(dailySaving),
            "monthlySavingRs", round(dailySaving * 30),
            "schedule", List.of(
                "10 AM-3 PM: pre-cool home using solar",
                "3-6 PM: normal cooling, shift washing/pump here",
                "6-10 PM: coast on stored coolness, avoid peak tariff",
                "After 10 PM: normal cooling at off-peak rate"),
            "hours", hours);
    }
    private double round(double v) { return Math.round(v * 100.0) / 100.0; }
}
