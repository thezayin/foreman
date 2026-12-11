package result

import "foreman/gateway/internal/core/errors"

type Result[T any] struct {
	Value     T
	Err       *errors.DomainError
	IsSuccess bool
}

func Success[T any](value T) Result[T] {
	return Result[T]{
		Value:     value,
		IsSuccess: true,
	}
}

func Failure[T any](err *errors.DomainError) Result[T] {
	return Result[T]{
		Err:       err,
		IsSuccess: false,
	}
}
