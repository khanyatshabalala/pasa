package com.pasa.backend.school;

import com.fasterxml.jackson.annotation.JsonProperty;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.io.IOException;
import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.Arrays;
import java.util.Set;
import java.util.stream.Collectors;

@Service
public class HCaptchaVerificationService {

    private static final Logger log = LoggerFactory.getLogger(HCaptchaVerificationService.class);
    private static final URI VERIFY_URI = URI.create("https://api.hcaptcha.com/siteverify");
    private static final HttpClient HTTP_CLIENT = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(3))
            .build();

    private final ObjectMapper objectMapper;
    private final String secret;
    private final Set<String> allowedHostnames;

    public HCaptchaVerificationService(
            ObjectMapper objectMapper,
            @Value("${pasa.hcaptcha.secret:}") String secret,
            @Value("${pasa.hcaptcha.allowed-hostnames:getpasa.netlify.app,localhost,127.0.0.1}") String allowedHostnames) {
        this.objectMapper = objectMapper;
        this.secret = secret;
        this.allowedHostnames = Arrays.stream(allowedHostnames.split(","))
                .map(String::trim)
                .filter(hostname -> !hostname.isEmpty())
                .map(String::toLowerCase)
                .collect(Collectors.toUnmodifiableSet());
    }

    public void verify(String token) {
        if (secret.isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE, "School registration verification is not configured");
        }

        String form = "secret=" + encode(secret) + "&response=" + encode(token);
        HttpRequest request = HttpRequest.newBuilder(VERIFY_URI)
                .timeout(Duration.ofSeconds(8))
                .header("Content-Type", "application/x-www-form-urlencoded")
                .POST(HttpRequest.BodyPublishers.ofString(form))
                .build();

        HCaptchaResponse result;
        try {
            HttpResponse<String> response = HTTP_CLIENT.send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() < 200 || response.statusCode() >= 300) {
                log.error("hCaptcha verification returned HTTP {}", response.statusCode());
                throw new ResponseStatusException(
                        HttpStatus.SERVICE_UNAVAILABLE, "Could not verify the accessibility challenge");
            }
            result = objectMapper.readValue(response.body(), HCaptchaResponse.class);
        } catch (InterruptedException exception) {
            Thread.currentThread().interrupt();
            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE, "Could not verify the accessibility challenge", exception);
        } catch (IOException exception) {
            log.error("Could not reach hCaptcha verification service", exception);
            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE, "Could not verify the accessibility challenge", exception);
        }

        if (!result.success()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Please complete the hCaptcha challenge");
        }
        if (result.hostname() == null
                || !allowedHostnames.contains(result.hostname().toLowerCase())) {
            log.warn("hCaptcha response returned an unrecognized hostname");
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Please complete the hCaptcha challenge");
        }
    }

    private static String encode(String value) {
        return URLEncoder.encode(value, StandardCharsets.UTF_8);
    }

    private record HCaptchaResponse(
            boolean success,
            String hostname,
            @JsonProperty("error-codes") String[] errorCodes) {}
}
