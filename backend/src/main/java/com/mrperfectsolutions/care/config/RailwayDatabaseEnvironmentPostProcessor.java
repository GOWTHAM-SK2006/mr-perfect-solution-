package com.mrperfectsolutions.care.config;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.env.EnvironmentPostProcessor;
import org.springframework.core.env.ConfigurableEnvironment;
import org.springframework.core.env.MapPropertySource;
import org.springframework.util.StringUtils;

import java.net.URI;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.Map;

/**
 * Normalizes Railway's DATABASE_URL (postgres:// or postgresql://) or PG* variables
 * into standard Spring Boot JDBC datasource properties before Flyway and JPA initialize.
 */
public class RailwayDatabaseEnvironmentPostProcessor implements EnvironmentPostProcessor {

    @Override
    public void postProcessEnvironment(ConfigurableEnvironment environment, SpringApplication application) {
        String rawUrl = environment.getProperty("DATABASE_URL");
        String springDsUrl = environment.getProperty("spring.datasource.url");

        if (!StringUtils.hasText(rawUrl) && StringUtils.hasText(environment.getProperty("PGHOST"))) {
            String host = environment.getProperty("PGHOST");
            String port = environment.getProperty("PGPORT", "5432");
            String db = environment.getProperty("PGDATABASE", "railway");
            Map<String, Object> props = new HashMap<>();
            props.put("spring.datasource.url", "jdbc:postgresql://" + host + ":" + port + "/" + db);
            putIfPresent(props, "spring.datasource.username", environment.getProperty("PGUSER"));
            putIfPresent(props, "spring.datasource.password", environment.getProperty("PGPASSWORD"));
            environment.getPropertySources().addFirst(new MapPropertySource("railwayPgProps", props));
            return;
        }

        String candidate = StringUtils.hasText(rawUrl) ? rawUrl.trim() : (StringUtils.hasText(springDsUrl) ? springDsUrl.trim() : null);
        if (!StringUtils.hasText(candidate)) {
            return;
        }

        Map<String, Object> props = new HashMap<>();
        if (candidate.startsWith("postgres://") || candidate.startsWith("postgresql://")) {
            URI uri = URI.create(candidate);
            String host = uri.getHost();
            int port = uri.getPort() > 0 ? uri.getPort() : 5432;
            String path = uri.getPath();
            String query = uri.getRawQuery();

            StringBuilder jdbc = new StringBuilder("jdbc:postgresql://")
                    .append(host)
                    .append(":")
                    .append(port)
                    .append(path != null ? path : "");
            if (StringUtils.hasText(query)) {
                jdbc.append("?").append(query);
            }
            props.put("spring.datasource.url", jdbc.toString());

            String userInfo = uri.getRawUserInfo();
            if (StringUtils.hasText(userInfo)) {
                String[] parts = userInfo.split(":", 2);
                if (parts.length >= 1 && StringUtils.hasText(parts[0]) && !StringUtils.hasText(environment.getProperty("DATABASE_USERNAME"))) {
                    props.put("spring.datasource.username", URLDecoder.decode(parts[0], StandardCharsets.UTF_8));
                }
                if (parts.length == 2 && !StringUtils.hasText(environment.getProperty("DATABASE_PASSWORD"))) {
                    props.put("spring.datasource.password", URLDecoder.decode(parts[1], StandardCharsets.UTF_8));
                }
            }
        } else if (candidate.startsWith("jdbc:postgresql://") && !StringUtils.hasText(springDsUrl)) {
            props.put("spring.datasource.url", candidate);
        }

        if (!StringUtils.hasText(environment.getProperty("spring.datasource.username"))) {
            putIfPresent(props, "spring.datasource.username", environment.getProperty("DATABASE_USERNAME"));
        }
        if (!StringUtils.hasText(environment.getProperty("spring.datasource.password"))) {
            putIfPresent(props, "spring.datasource.password", environment.getProperty("DATABASE_PASSWORD"));
        }

        if (!props.isEmpty()) {
            environment.getPropertySources().addFirst(new MapPropertySource("railwayDatabaseProps", props));
        }
    }

    private void putIfPresent(Map<String, Object> map, String key, String value) {
        if (StringUtils.hasText(value)) {
            map.put(key, value);
        }
    }
}

