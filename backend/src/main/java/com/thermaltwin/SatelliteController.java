package com.thermaltwin;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.web.bind.annotation.*;
import java.net.URI;
import java.net.http.*;
import java.time.Instant;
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

        Double irradiance = null, avgTemp = null;
        try {
            JsonNode params = new ObjectMapper().readTree(body)
                    .path("properties").path("parameter");
            JsonNode irr = params.path("ALLSKY_SFC_SW_DWN").path("ANN");
            JsonNode tmp = params.path("T2M").path("ANN");
            if (irr.isNumber()) irradiance = irr.asDouble();
            if (tmp.isNumber()) avgTemp = tmp.asDouble();
        } catch (Exception ignored) {}

        double roofSqFt = homeSizeSqFt * 0.65;
        double maxSolarKw = Math.round(roofSqFt / 100.0 * 10.0) / 10.0;
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("latitude", lat);
        out.put("longitude", lon);
        out.put("estimatedRoofSqFt", Math.round(roofSqFt));
        out.put("maxSolarKwOnRoof", maxSolarKw);
        out.put("shadeRisk", "unknown until Sentinel imagery analysis");
        Map<String, Object> monthlyIrr = new LinkedHashMap<>();
        Map<String, Object> monthlyTmp = new LinkedHashMap<>();
        try {
            JsonNode params = new ObjectMapper().readTree(body).path("properties").path("parameter");
            for (String m : List.of("JAN","FEB","MAR","APR","MAY","JUN","JUL","AUG","SEP","OCT","NOV","DEC")) {
                JsonNode i = params.path("ALLSKY_SFC_SW_DWN").path(m);
                JsonNode t = params.path("T2M").path(m);
                if (i.isNumber()) monthlyIrr.put(m, i.asDouble());
                if (t.isNumber()) monthlyTmp.put(m, t.asDouble());
            }
        } catch (Exception ignored) {}
        out.put("monthlyIrradiance", monthlyIrr);
        out.put("monthlyTemp", monthlyTmp);
        out.put("source", "NASA POWER (satellite-derived solar climatology)");
        out.put("sourceUrl", url);
        out.put("fetchedAt", Instant.now().toString());
        out.put("solarIrradianceKwhM2Day", irradiance);
        out.put("avgTempC", avgTemp);
        out.put("roofFormula", "Roof estimate = 65% of home size; max solar = roof sq ft / 100. Sentinel roof outline coming next.");
        return out;
    }
}
