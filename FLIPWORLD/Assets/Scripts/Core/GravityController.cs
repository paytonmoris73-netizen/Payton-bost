using UnityEngine;
using System;

namespace FlipWorld.Core
{
    public class GravityController : MonoBehaviour
    {
        [Header("Gravity Settings")]
        [SerializeField] private float gravityStrength = 25f;
        [SerializeField] private float maxFallSpeed = 40f;

        [Header("Surface Detection")]
        [SerializeField] private float groundCheckDistance = 0.15f;
        [SerializeField] private float groundCheckRadius = 0.3f;
        [SerializeField] private LayerMask groundMask = ~0;

        private GravityAxis _currentAxis = GravityAxis.Down;
        private Vector3 _gravityVector;
        private Vector3 _upDirection;
        private bool _isGrounded;
        private Vector3 _groundNormal;
        private RaycastHit _groundHit;

        public GravityAxis CurrentAxis => _currentAxis;
        public Vector3 GravityVector => _gravityVector;
        public Vector3 UpDirection => _upDirection;
        public bool IsGrounded => _isGrounded;
        public Vector3 GroundNormal => _groundNormal;
        public float Strength => gravityStrength;
        public float MaxFallSpeed => maxFallSpeed;

        public event Action<GravityAxis, GravityAxis> OnGravityChanged;

        private Rigidbody _rb;
        private CapsuleCollider _capsule;

        private void Awake()
        {
            _rb = GetComponent<Rigidbody>();
            _capsule = GetComponent<CapsuleCollider>();

            _rb.useGravity = false;
            _rb.constraints = RigidbodyConstraints.FreezeRotation;
            _rb.interpolation = RigidbodyInterpolation.Interpolate;
            _rb.collisionDetectionMode = CollisionDetectionMode.ContinuousDynamic;

            SetGravityAxis(_currentAxis, true);
        }

        public void SetGravityAxis(GravityAxis newAxis, bool immediate = false)
        {
            GravityAxis oldAxis = _currentAxis;
            _currentAxis = newAxis;
            _gravityVector = GravityDirectionHelper.ToVector(newAxis) * gravityStrength;
            _upDirection = -GravityDirectionHelper.ToVector(newAxis);

            if (!immediate)
                OnGravityChanged?.Invoke(oldAxis, newAxis);
        }

        public void CheckGround(Vector3 feetPosition, float capsuleHeight)
        {
            Vector3 origin = feetPosition + _upDirection * (groundCheckRadius + 0.02f);
            float castDist = groundCheckRadius + groundCheckDistance;

            _isGrounded = Physics.SphereCast(
                origin, groundCheckRadius, -_upDirection,
                out _groundHit, castDist, groundMask,
                QueryTriggerInteraction.Ignore
            );

            _groundNormal = _isGrounded ? _groundHit.normal : _upDirection;
        }

        public Vector3 GetGravityForce(Vector3 currentVelocity)
        {
            if (_isGrounded)
                return Vector3.zero;

            float fallComponent = Vector3.Dot(currentVelocity, -_upDirection);
            if (fallComponent >= maxFallSpeed)
                return Vector3.zero;

            return _gravityVector;
        }

        public Vector3 ProjectOnGravityPlane(Vector3 vector)
        {
            return vector - Vector3.Dot(vector, _upDirection) * _upDirection;
        }
    }
}
