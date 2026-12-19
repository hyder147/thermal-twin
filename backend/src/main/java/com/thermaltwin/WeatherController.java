package com.thermaltwin;

import org.springframework.web.bind.annotation.*;
import java.net.URI;
import java.net.http.*;

@RestController
@RequestMapping("/api")
@CrossOrigin(origins = "*")
public class WeatherController {
    @GetMapping("/weather")
    public String weather(@RequestParam(defaultValue = "24.8607") double lat,
                            @RequestParam(defaultValue = "67.0011") double lon) throws Exception {
        String url = "https://api.open-meteo.com/v1/forecast?latitude=" + lat
            + "&longitude=" + lon
            + "&hourly=temperature_2m,shortwave_radiation&forecast_days=2&timezone=auto";
        HttpResponse<String> resp = HttpClient.newHttpClient().send(
            HttpRequest.newBuilder().uri(URI.create(url)).build(),
            HttpResponse.BodyHandlers.ofString());
        return resp.body();
    }
}
