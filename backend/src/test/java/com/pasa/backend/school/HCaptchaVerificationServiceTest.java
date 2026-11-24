package com.pasa.backend.school;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class HCaptchaVerificationServiceTest {

    @Test
    void failsClosedWhenSecretIsNotConfigured() {
        HCaptchaVerificationService service =
                new HCaptchaVerificationService(new ObjectMapper(), "", "getpasa.netlify.app");

        assertThatThrownBy(() -> service.verify("token"))
                .isInstanceOf(ResponseStatusException.class)
                .satisfies(error -> assertThat(((ResponseStatusException) error).getStatusCode())
                        .isEqualTo(HttpStatus.SERVICE_UNAVAILABLE));
    }
}
