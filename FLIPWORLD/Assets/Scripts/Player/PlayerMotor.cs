using UnityEngine;
using FlipWorld.Core;

namespace FlipWorld.Player
{
    [RequireComponent(typeof(Rigidbody), typeof(CapsuleCollider))]
    [RequireComponent(typeof(GravityController), typeof(GravityTransitionSystem))]
    public class PlayerMotor : MonoBehaviour
    {
        [Header("Movement")]
        [SerializeField] private float moveSpeed = 8f;
        [SerializeField] private float acceleration = 50f;
        [SerializeField] private float deceleration = 40f;
        [SerializeField] private float airAcceleration = 20f;
        [SerializeField] private float airDeceleration = 10f;

        [Header("Jumping")]
        [SerializeField] private float jumpForce = 12f;
        [SerializeField] private float coyoteTime = 0.12f;
        [SerializeField] private float jumpBufferTime = 0.15f;
        [SerializeField] private float jumpCutMultiplier = 0.4f;

        [Header("Dash")]
        [SerializeField] private float dashSpeed = 20f;
        [SerializeField] private float dashDuration = 0.2f;
        [SerializeField] private float dashCooldown = 0.8f;

        private Rigidbody _rb;
        private CapsuleCollider _capsule;
        private GravityController _gravity;
        private GravityTransitionSystem _transition;

        private Vector3 _moveInput;
        private bool _jumpRequested;
        private bool _jumpHeld;
        private bool _dashRequested;

        private float _lastGroundedTime;
        private float _lastJumpRequestTime;
        private bool _hasJumped;

        private bool _isDashing;
        private float _dashTimer;
        private float _lastDashTime;
        private Vector3 _dashDirection;

        public bool IsGrounded => _gravity.IsGrounded;
        public bool IsDashing => _isDashing;
        public Vector3 Velocity => _rb.linearVelocity;
        public float NormalizedSpeed => _gravity.ProjectOnGravityPlane(_rb.linearVelocity).magnitude / moveSpeed;

        private void Awake()
        {
            _rb = GetComponent<Rigidbody>();
            _capsule = GetComponent<CapsuleCollider>();
            _gravity = GetComponent<GravityController>();
            _transition = GetComponent<GravityTransitionSystem>();
        }

        public void SetMoveInput(Vector3 worldDirection)
        {
            _moveInput = _gravity.ProjectOnGravityPlane(worldDirection).normalized;
            if (worldDirection.sqrMagnitude < 0.01f)
                _moveInput = Vector3.zero;
        }

        public void RequestJump() { _jumpRequested = true; _lastJumpRequestTime = Time.time; }
        public void SetJumpHeld(bool held) { _jumpHeld = held; }
        public void RequestDash() { _dashRequested = true; }

        private void FixedUpdate()
        {
            float capsuleHalfHeight = _capsule.height * 0.5f * transform.lossyScale.y;
            Vector3 feetPos = transform.position - _gravity.UpDirection * capsuleHalfHeight;
            _gravity.CheckGround(feetPos, _capsule.height);

            if (_gravity.IsGrounded)
            {
                _lastGroundedTime = Time.time;
                _hasJumped = false;
            }

            if (_isDashing)
            {
                HandleDash();
                return;
            }

            ApplyMovement();
            HandleJump();
            HandleDashRequest();
            ApplyGravity();
        }

        private void ApplyMovement()
        {
            Vector3 velocity = _rb.linearVelocity;
            Vector3 horizontalVel = _gravity.ProjectOnGravityPlane(velocity);
            float verticalSpeed = Vector3.Dot(velocity, _gravity.UpDirection);

            Vector3 targetVel = _moveInput * moveSpeed;

            bool grounded = _gravity.IsGrounded;
            float accel = grounded
                ? (_moveInput.sqrMagnitude > 0.01f ? acceleration : deceleration)
                : (_moveInput.sqrMagnitude > 0.01f ? airAcceleration : airDeceleration);

            Vector3 newHorizontal = Vector3.MoveTowards(horizontalVel, targetVel, accel * Time.fixedDeltaTime);

            if (grounded && _gravity.GroundNormal != _gravity.UpDirection)
            {
                newHorizontal = Vector3.ProjectOnPlane(newHorizontal, _gravity.GroundNormal);
                float speed = newHorizontal.magnitude;
                newHorizontal = newHorizontal.normalized * speed;
            }

            _rb.linearVelocity = newHorizontal + _gravity.UpDirection * verticalSpeed;
        }

        private void HandleJump()
        {
            bool canCoyote = (Time.time - _lastGroundedTime <= coyoteTime) && !_hasJumped;
            bool buffered = (Time.time - _lastJumpRequestTime <= jumpBufferTime);

            if (_jumpRequested || buffered)
            {
                if (_gravity.IsGrounded || canCoyote)
                {
                    ExecuteJump();
                    _jumpRequested = false;
                    return;
                }
            }

            if (!_jumpHeld && !_gravity.IsGrounded && !_hasJumped)
            {
                float verticalSpeed = Vector3.Dot(_rb.linearVelocity, _gravity.UpDirection);
                if (verticalSpeed > 0)
                {
                    Vector3 horizontal = _gravity.ProjectOnGravityPlane(_rb.linearVelocity);
                    _rb.linearVelocity = horizontal + _gravity.UpDirection * (verticalSpeed * jumpCutMultiplier);
                }
            }

            _jumpRequested = false;
        }

        private void ExecuteJump()
        {
            _hasJumped = true;
            _lastGroundedTime = -1f;

            Vector3 horizontal = _gravity.ProjectOnGravityPlane(_rb.linearVelocity);
            _rb.linearVelocity = horizontal + _gravity.UpDirection * jumpForce;
        }

        private void HandleDashRequest()
        {
            if (!_dashRequested) return;
            _dashRequested = false;

            if (Time.time - _lastDashTime < dashCooldown) return;

            _dashDirection = _moveInput.sqrMagnitude > 0.01f
                ? _moveInput.normalized
                : _gravity.ProjectOnGravityPlane(transform.forward).normalized;

            _isDashing = true;
            _dashTimer = dashDuration;
            _lastDashTime = Time.time;
        }

        private void HandleDash()
        {
            _rb.linearVelocity = _dashDirection * dashSpeed;
            _dashTimer -= Time.fixedDeltaTime;

            if (_dashTimer <= 0f)
            {
                _isDashing = false;
                _rb.linearVelocity = _dashDirection * moveSpeed;
            }
        }

        private void ApplyGravity()
        {
            Vector3 gravForce = _gravity.GetGravityForce(_rb.linearVelocity);
            _rb.AddForce(gravForce, ForceMode.Acceleration);
        }
    }
}
