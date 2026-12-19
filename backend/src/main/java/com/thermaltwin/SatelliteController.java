package com.thermaltwin;

import org.springframework.web.bind.annotation.*;
import java.net.URI;
import java.net.http.*;
import java.util.*;

@RestController
@RequestMapping("/api")
@CrossOrigin(origins = "*")
public class SatelliteController {

    // NASA POWER solar climatology + roof estimate.
    // Satellite imagery (Sentinel) phase: roof outline/shade detection later.
    @GetMapping("/satellite")
    public Map<String, Object> satellite(
            @RequestParam(defaultValue = "24.8607") double lat,
            @RequestParam(defaultValue = "67.0011") double lon,
            @RequestParam(defaultValue = "1500") double homeSizeSqFt) throws Exception {
        String url = "https://power.larc.nasa.gov/api/temporal/climatology/point"
            + "?parameters=ALLSKY_SFC_SW_DWN,T2M&community=RE&longitude=" + lon
            + "&latitude=" + lat + "&format=JSON";
        String body = HttpClient.newHttpClient().send(
            HttpRequest.newBuilder().uri(URI.create(url)).build(),
            HttpResponse.BodyHandlers.ofString()).body();
        double roofSqFt = homeSizeSqFt * 0.65;
        double maxSolarKw = Math.round(roofSqFt / 100.0 * 10.0) / 10.0;
        return Map.of(
            "latitude", lat, "longitude", lon,
            "estimatedRoofSqFt", Math.round(roofSqFt),
            "maxSolarKwOnRoof", maxSolarKw,
            "shadeRisk", "unknown until Sentinel imagery analysis",
            "nasaPowerRaw", body.substring(0, Math.min(800, body.length())));
    }
}
