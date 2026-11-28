package com.cabbooking.config;

import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;

@Converter
public class BooleanIntegerConverter implements AttributeConverter<Boolean, Integer> {

  @Override
  public Integer convertToDatabaseColumn(Boolean attribute) {
    return Boolean.TRUE.equals(attribute) ? 1 : 0;
  }

  @Override
  public Boolean convertToEntityAttribute(Integer dbData) {
    return dbData != null && dbData != 0;
  }
}
