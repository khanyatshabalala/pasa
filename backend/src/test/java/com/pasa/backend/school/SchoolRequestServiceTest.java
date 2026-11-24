package com.pasa.backend.school;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.server.ResponseStatusException;

import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.verify;

@ExtendWith(MockitoExtension.class)
class SchoolRequestServiceTest {

    @Mock private JdbcTemplate jdbc;
    @Mock private HCaptchaVerificationService captchaVerificationService;

    private SchoolRequestService service;

    @BeforeEach
    void setUp() {
        service = new SchoolRequestService(jdbc, captchaVerificationService);
    }

    @Test
    void rejectsSubmissionWhenCaptchaVerificationFails() {
        CreateSchoolRequestSubmission submission = new CreateSchoolRequestSubmission(
                "Example School",
                "Gauteng",
                "Johannesburg",
                "A Person",
                "principal",
                "person@example.com",
                null,
                null,
                "invalid-token");
        doThrow(new ResponseStatusException(org.springframework.http.HttpStatus.BAD_REQUEST))
                .when(captchaVerificationService).verify("invalid-token");

        assertThatThrownBy(() -> service.submit(submission))
                .isInstanceOf(ResponseStatusException.class);

        verify(jdbc, never()).update(
                org.mockito.ArgumentMatchers.anyString(),
                org.mockito.ArgumentMatchers.<Object[]>any());
    }
}
